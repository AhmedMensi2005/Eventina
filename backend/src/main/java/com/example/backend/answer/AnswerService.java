
package com.example.backend.answer;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.question.Question;
import com.example.backend.question.QuestionRepository;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.RegistrationRepository;

@Service
public class AnswerService {

    private final AnswerRepository answerRepository;
    private final QuestionRepository questionRepository;
    private final RegistrationRepository registrationRepository;

    public AnswerService(
            AnswerRepository answerRepository,
            QuestionRepository questionRepository,
            RegistrationRepository registrationRepository) {
        this.answerRepository = answerRepository;
        this.questionRepository = questionRepository;
        this.registrationRepository = registrationRepository;
    }

    @Transactional
    @PreAuthorize("isAuthenticated()")
    public List<Answer> submitAnswers(
            Long registrationId,
            List<AnswerRequest> requests) {

        EventRegistration registration =
            registrationRepository.findById(registrationId)
                .orElseThrow(() ->
                    new IllegalArgumentException("Registration not found."));

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean staff = authentication.getAuthorities().stream().anyMatch(authority ->
            authority.getAuthority().equals("ROLE_ORGANIZER") || authority.getAuthority().equals("ROLE_ADMIN"));
        if (!staff && !registration.getUser().getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new AccessDeniedException("You can only submit answers for your own registration");
        }
        if (requests == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Answers are required");
        }

        Set<Long> questionIds = new HashSet<>();
        List<Answer> answers = new ArrayList<>();

        for (AnswerRequest request : requests) {

            if (request == null || request.getContent() == null || request.getQuestionId() == null ||
                !questionIds.add(request.getQuestionId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Invalid or duplicate question in submission.");
            }

            Question question = questionRepository
                .findById(request.getQuestionId())
                .orElseThrow(() ->
                    new IllegalArgumentException("Question not found."));

            if (question.getType() == Question.QuestionType.EVENT_SPECIFIC &&
                (question.getEvent() == null || !question.getEvent().getId().equals(registration.getEvent().getId()))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Question does not belong to this event");
            }

            // Check whether this registration already has an answer.
            Answer answer = answerRepository
                .findByRegistrationIdAndQuestionId(
                    registrationId,
                    request.getQuestionId()
                )
                .orElseGet(Answer::new);

            // Create or update the answer.
            answer.setRegistration(registration);
            answer.setQuestion(question);
            answer.setContent(request.getContent());

            answers.add(answer);
        }

        return answerRepository.saveAll(answers);
    }
}
