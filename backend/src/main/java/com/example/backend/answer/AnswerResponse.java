
package com.example.backend.answer;

public class AnswerResponse {

    private Long questionId;
    private String question;
    private String questionType;
    private String answer;

    public AnswerResponse(
            Long questionId,
            String question,
            String questionType,
            String answer) {
        this.questionId = questionId;
        this.question = question;
        this.questionType = questionType;
        this.answer = answer;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public String getQuestion() {
        return question;
    }

    public String getQuestionType() {
        return questionType;
    }

    public String getAnswer() {
        return answer;
    }
}
