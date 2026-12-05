package com.example.backend.question;

/** Keep the event reference used by the Join Form, not the full JPA object graph. */
public record QuestionResponse(Long id, String content, Question.QuestionType type, EventReference event) {
    public record EventReference(Long id) {}

    public static QuestionResponse from(Question question) {
        return new QuestionResponse(question.getId(), question.getContent(), question.getType(),
                question.getEvent() == null ? null : new EventReference(question.getEvent().getId()));
    }
}
