
package com.example.backend.question;

import java.util.List;

import org.springframework.stereotype.Service;

import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;

@Service
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final EventRepository eventRepository;

    public QuestionService(
            QuestionRepository questionRepository,
            EventRepository eventRepository) {
        this.questionRepository = questionRepository;
        this.eventRepository = eventRepository;
    }

    public List<Question> findAll() {
        return questionRepository.findAll();
    }

    public Question findById(Long id) {
        return questionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Question not found"));
    }

    public List<Question> findByEvent(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));

        List<Question> questions = questionRepository.findAll();

        return questions.stream()
                .filter(q ->
                        q.getType() == Question.QuestionType.DEFAULT
                        || (q.getType() == Question.QuestionType.EVENT_SPECIFIC
                        && q.getEvent() != null
                        && q.getEvent().getId().equals(event.getId())))
                .toList();
    }

    public Question create(Question question) {
        validateQuestion(question);
        return questionRepository.save(question);
    }

    public Question update(Long id, Question updatedQuestion) {
        Question existingQuestion = findById(id);

        existingQuestion.setContent(updatedQuestion.getContent());
        existingQuestion.setType(updatedQuestion.getType());
        existingQuestion.setEvent(updatedQuestion.getEvent());

        validateQuestion(existingQuestion);

        return questionRepository.save(existingQuestion);
    }

    public void delete(Long id) {
        Question question = findById(id);
        questionRepository.delete(question);
    }

    private void validateQuestion(Question question) {
        if (question.getContent() == null || question.getContent().isBlank()) {
            throw new RuntimeException("Question content cannot be empty");
        }

        if (question.getType() == null) {
            throw new RuntimeException("Question type is required");
        }

        if (question.getType() == Question.QuestionType.DEFAULT) {
            question.setEvent(null);
        }

        if (question.getType() == Question.QuestionType.EVENT_SPECIFIC) {
            if (question.getEvent() == null || question.getEvent().getId() == null) {
                throw new RuntimeException("Event is required for event-specific questions");
            }

            Event event = eventRepository.findById(question.getEvent().getId())
                    .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
        org.springframework.http.HttpStatus.NOT_FOUND,
        "Event not found"
));

            question.setEvent(event);
        }
    }
}
