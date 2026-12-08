
package com.example.backend.question;

import java.util.List;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.event.EventStaffAccess;
import com.example.backend.user.Admin;
import com.example.backend.user.User;

@Service
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final EventRepository eventRepository;
    private final EventStaffAccess eventStaffAccess;

    public QuestionService(
            QuestionRepository questionRepository,
            EventRepository eventRepository,
            EventStaffAccess eventStaffAccess) {
        this.questionRepository = questionRepository;
        this.eventRepository = eventRepository;
        this.eventStaffAccess = eventStaffAccess;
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
        requireManageQuestion(question);
        return questionRepository.save(question);
    }

    public Question update(Long id, Question updatedQuestion) {
        Question existingQuestion = findById(id);
        // The old event and the new one must both be manageable, so a form
        // cannot be moved out of the caller's scope.
        requireManageQuestion(existingQuestion);

        existingQuestion.setContent(updatedQuestion.getContent());
        existingQuestion.setType(updatedQuestion.getType());
        existingQuestion.setEvent(updatedQuestion.getEvent());

        validateQuestion(existingQuestion);
        requireManageQuestion(existingQuestion);

        return questionRepository.save(existingQuestion);
    }

    public void delete(Long id) {
        Question question = findById(id);
        requireManageQuestion(question);
        questionRepository.delete(question);
    }

    // Global default questions are admin-owned; event questions follow the
    // event's admin/manager scope. Organizers can read but not change forms.
    private void requireManageQuestion(Question question) {
        User user = eventStaffAccess.requireStaffAccount();

        if (question.getType() == Question.QuestionType.DEFAULT) {
            if (!(user instanceof Admin)) {
                throw new AccessDeniedException("Only an admin can change default questions");
            }
            return;
        }

        eventStaffAccess.requireManage(question.getEvent().getId());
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
