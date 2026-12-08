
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

import com.example.backend.event.EventStaffAccess;
import com.example.backend.question.Question;
import com.example.backend.question.QuestionRepository;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.RegistrationRepository;

@Service
public class AnswerService {

    private final AnswerRepository answerRepository;
    private final QuestionRepository questionRepository;
    private final RegistrationRepository registrationRepository;
    private final EventStaffAccess eventStaffAccess;

    public AnswerService(
            AnswerRepository answerRepository,
            QuestionRepository questionRepository,
            RegistrationRepository registrationRepository,
            EventStaffAccess eventStaffAccess) {

        this.answerRepository = answerRepository;
        this.questionRepository = questionRepository;
        this.registrationRepository = registrationRepository;
        this.eventStaffAccess = eventStaffAccess;
    }

    // Submit or update participant answers
    @Transactional
    @PreAuthorize("isAuthenticated()")
    public List<Answer> submitAnswers(
            Long registrationId,
            List<AnswerRequest> requests) {

        // 1. Verify registration exists
        EventRegistration registration =
            registrationRepository.findById(registrationId)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Registration not found."
                ));

        // 2. Validate submitted answers
        if (requests == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Answers are required."
            );
        }

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        // Answers are personal data written by the participant themselves.
        if (!registration.getUser().getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new AccessDeniedException("You can only submit answers for your own registration");
        }

        Set<Long> questionIds = new HashSet<>();
        List<Answer> answers = new ArrayList<>();

        // 3. Process each answer
        for (AnswerRequest request : requests) {

            if (request == null || request.getContent() == null || request.getQuestionId() == null ||
                !questionIds.add(request.getQuestionId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Invalid or duplicate question in submission.");
            }

            // 4. Verify question exists
            Question question = questionRepository
                .findById(request.getQuestionId())
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Question not found."
                ));

            // 5. Validate question belongs to this event
            if (question.getType() == Question.QuestionType.EVENT_SPECIFIC) {

                if (question.getEvent() == null ||
                    question.getEvent().getId() == null ||
                    !question.getEvent().getId()
                        .equals(registration.getEvent().getId())) {

                    throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "This question does not belong to the registered event."
                    );
                }
            }

            // 6. Update existing answer or create a new one
            Answer answer = answerRepository
                .findByRegistrationIdAndQuestionId(
                    registrationId,
                    request.getQuestionId()
                )
                .orElseGet(Answer::new);

            answer.setRegistration(registration);
            answer.setQuestion(question);
            answer.setContent(request.getContent());

            answers.add(answer);
        }

        // 7. Save all answers
        return answerRepository.saveAll(answers);
    }

    // Retrieve answers for a participant registration
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<AnswerResponse> getAnswersByRegistration(
            Long registrationId) {

        // 1. Verify registration exists and the caller may see it.
        EventRegistration registration = registrationRepository.findById(registrationId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Registration not found."
            ));

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean owner = registration.getUser().getEmail().equalsIgnoreCase(authentication.getName());
        if (!owner && !eventStaffAccess.canAccess(authentication.getName(), registration.getEvent())) {
            throw new AccessDeniedException("You cannot read answers for this registration");
        }

        // 2. Retrieve and map answers
        return answerRepository.findByRegistrationIdOrderByIdAsc(registrationId)
            .stream()
            .map(answer -> new AnswerResponse(
                answer.getQuestion().getId(),
                answer.getQuestion().getContent(),
                answer.getQuestion().getType().name(),
                answer.getContent()
            ))
            .toList();
    }
}
