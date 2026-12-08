package com.example.backend.invitation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailSendException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.invitation.dto.AcceptInvitationRequest;
import com.example.backend.invitation.dto.InviteUserRequest;
import com.example.backend.notification.InvitationEmailSender;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.dto.AuthUserResponse;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:invitation-tests;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=10000")
class InvitationServiceTests {

    @Autowired InvitationService invitationService;
    @Autowired InvitationRepository invitationRepository;
    @Autowired UserRepository userRepository;
    @Autowired CompanyRepository companyRepository;

    @MockitoBean InvitationEmailSender emailSender;

    private Admin admin;
    private Long companyId;

    @BeforeEach
    void setUp() {
        reset(emailSender);
        invitationRepository.deleteAll();
        userRepository.deleteAll();
        companyRepository.deleteAll();

        Company company = new Company();
        company.setName("Acme Events");
        company.setEmail("contact@acme.test");
        company = companyRepository.saveAndFlush(company);
        companyId = company.getId();

        admin = new Admin();
        admin.setFirstName("Ada");
        admin.setLastName("Admin");
        admin.setEmail("ada@acme.test");
        admin.setPassword("not-used-in-these-tests");
        admin.setActive(true);
        admin.setEmailVerified(true);
        admin.setCompany(company);
        admin = userRepository.saveAndFlush(admin);

        authenticateAs("ada@acme.test", "ROLE_ADMIN");
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void adminInvitationCreatesPendingManagerAndSendsEmail() {
        invitationService.invite(new InviteUserRequest("new.manager@example.com", StaffRole.MANAGER));

        User pending = userRepository.findByEmailIgnoreCase("new.manager@example.com").orElseThrow();
        assertThat(pending).isInstanceOf(Manager.class);
        assertThat(pending.isActive()).isFalse();
        assertThat(pending.isEmailVerified()).isFalse();

        Invitation invitation = invitationRepository.findByUserId(pending.getId()).orElseThrow();
        assertThat(invitation.getRole()).isEqualTo(StaffRole.MANAGER);
        assertThat(invitation.getCompany().getId()).isEqualTo(companyId);
        assertThat(invitation.isAccepted()).isFalse();
        assertThat(invitation.getExpiresAt()).isAfter(Instant.now());

        verify(emailSender).send(any(Invitation.class), eq("Ada Admin"));
    }

    @Test
    void emailFailureRollsBackThePendingUserAndInvitation() {
        doThrow(new MailSendException("SMTP is unavailable"))
                .when(emailSender).send(any(Invitation.class), anyString());

        assertThatThrownBy(() -> invitationService.invite(
                new InviteUserRequest("rolled.back@example.com", StaffRole.ORGANIZER)))
                .isInstanceOf(MailSendException.class);

        assertThat(userRepository.findByEmailIgnoreCase("rolled.back@example.com")).isEmpty();
        assertThat(invitationRepository.count()).isZero();
    }

    @Test
    void acceptingAnInvitationActivatesTheAccount() {
        invitationService.invite(new InviteUserRequest("new.organizer@example.com", StaffRole.ORGANIZER));

        User pending = userRepository.findByEmailIgnoreCase("new.organizer@example.com").orElseThrow();
        String token = invitationRepository.findByUserId(pending.getId()).orElseThrow().getToken();

        AuthUserResponse accepted = invitationService.accept(
                new AcceptInvitationRequest(token, "Nina", "Organizer", "password123"));

        assertThat(accepted.firstName()).isEqualTo("Nina");
        assertThat(accepted.lastName()).isEqualTo("Organizer");
        assertThat(accepted.active()).isTrue();
        assertThat(accepted.emailVerified()).isTrue();

        Invitation invitation = invitationRepository.findByUserId(pending.getId()).orElseThrow();
        assertThat(invitation.isAccepted()).isTrue();
    }

    @Test
    void anExpiredInvitationCannotBeValidated() {
        invitationService.invite(new InviteUserRequest("late@example.com", StaffRole.MANAGER));

        User pending = userRepository.findByEmailIgnoreCase("late@example.com").orElseThrow();
        Invitation invitation = invitationRepository.findByUserId(pending.getId()).orElseThrow();
        invitation.refresh(
                invitation.getToken(),
                invitation.getInvitedByName(),
                invitation.getCreatedAt(),
                Instant.now().minusSeconds(60));
        invitationRepository.saveAndFlush(invitation);

        assertThatThrownBy(() -> invitationService.validate(invitation.getToken()))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        exception -> assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.GONE));
    }

    @Test
    void pendingInvitationCanBeResentWithoutBeingBlocked() {
        invitationService.invite(new InviteUserRequest("again@example.com", StaffRole.ORGANIZER));
        invitationService.invite(new InviteUserRequest("again@example.com", StaffRole.ORGANIZER));

        User pending = userRepository.findByEmailIgnoreCase("again@example.com").orElseThrow();
        assertThat(invitationRepository.findByUserId(pending.getId())).isPresent();
        assertThat(invitationRepository.count()).isEqualTo(1);
        verify(emailSender, times(2)).send(any(Invitation.class), anyString());
    }

    @Test
    void companyCanHaveMultiplePendingInvitations() {
        invitationService.invite(new InviteUserRequest("first@example.com", StaffRole.ORGANIZER));
        invitationService.invite(new InviteUserRequest("second@example.com", StaffRole.MANAGER));

        assertThat(userRepository.findByEmailIgnoreCase("first@example.com")).isPresent();
        assertThat(userRepository.findByEmailIgnoreCase("second@example.com")).isPresent();
        assertThat(invitationRepository.count()).isEqualTo(2);
        verify(emailSender, times(2)).send(any(Invitation.class), anyString());
    }

    @Test
    void adminCanChangeTheRoleOfAPendingInvitation() {
        invitationService.invite(new InviteUserRequest("switch@example.com", StaffRole.ORGANIZER));
        invitationService.invite(new InviteUserRequest("switch@example.com", StaffRole.MANAGER));

        User pending = userRepository.findByEmailIgnoreCase("switch@example.com").orElseThrow();
        assertThat(pending).isInstanceOf(Manager.class);
        assertThat(invitationRepository.findByUserId(pending.getId()).orElseThrow().getRole())
                .isEqualTo(StaffRole.MANAGER);
        assertThat(invitationRepository.count()).isEqualTo(1);
        verify(emailSender, times(2)).send(any(Invitation.class), anyString());
    }

    private static void authenticateAs(String email, String authority) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        email,
                        null,
                        List.of(new SimpleGrantedAuthority(authority))));
    }
}
