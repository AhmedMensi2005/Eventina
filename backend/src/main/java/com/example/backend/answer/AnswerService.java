
package com.example.backend.answer;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
    public List<Answer> submitAnswers(
            Long registrationId,
            List<AnswerRequest> requests) {

        EventRegistration registration =
            registrationRepository.findById(registrationId)
                .orElseThrow(() ->
                    new IllegalArgumentException("Registration not found."));

        Set<Long> questionIds = new HashSet<>();
        List<Answer> answers = new ArrayList<>();

        for (AnswerRequest request : requests) {

            if (request.getQuestionId() == null ||
                !questionIds.add(request.getQuestionId())) {
                throw new IllegalArgumentException(
                    "Invalid or duplicate question in submission.");
            }

            Question question = questionRepository
                .findById(request.getQuestionId())
                .orElseThrow(() ->
                    new IllegalArgumentException("Question not found."));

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

        return answerRepository.saveAll(answers);
    }

    @Transactional(readOnly = true)
    public List<AnswerResponse> getAnswersByRegistration(
            Long registrationId) {

        if (!registrationRepository.existsById(registrationId)) {
            throw new IllegalArgumentException("Registration not found.");
        }

        return answerRepository.findByRegistrationId(registrationId)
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
