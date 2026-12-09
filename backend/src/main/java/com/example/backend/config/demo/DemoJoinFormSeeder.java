package com.example.backend.config.demo;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.example.backend.config.demo.DemoEventSeeder.SeededEvent;
import com.example.backend.joinforum.JoinForum;
import com.example.backend.joinforum.JoinForumRepository;
import com.example.backend.question.Question;
import com.example.backend.question.QuestionRepository;

/** Creates a join forum and event-specific questions for every demo event. */
@Component
class DemoJoinFormSeeder {

    /** A saved question and the answers demo participants choose from. */
    record SeededQuestion(Question question, List<String> answers) {
    }

    private final JoinForumRepository forums;
    private final QuestionRepository questions;

    DemoJoinFormSeeder(JoinForumRepository forums, QuestionRepository questions) {
        this.forums = forums;
        this.questions = questions;
    }

    /** The questions of each event, by event id. */
    Map<Long, List<SeededQuestion>> seed(List<SeededEvent> events) {
        Map<Long, List<SeededQuestion>> byEvent = new HashMap<>();
        for (SeededEvent seeded : events) {
            createForum(seeded);
            byEvent.put(seeded.event().getId(), createQuestions(seeded));
        }
        return byEvent;
    }

    private void createForum(SeededEvent seeded) {
        JoinForum forum = new JoinForum();
        forum.setTitle(seeded.spec().content().formTitle());
        forum.setEvent(seeded.event());
        forums.save(forum);
    }

    private List<SeededQuestion> createQuestions(SeededEvent seeded) {
        List<SeededQuestion> created = new ArrayList<>();
        for (String line : seeded.spec().content().questions()) {
            String[] parts = line.split("\\|");
            Question question = new Question();
            question.setContent(parts[0]);
            question.setType(Question.QuestionType.EVENT_SPECIFIC);
            question.setEvent(seeded.event());
            created.add(new SeededQuestion(questions.save(question),
                    Arrays.asList(parts).subList(1, parts.length)));
        }
        return created;
    }
}
