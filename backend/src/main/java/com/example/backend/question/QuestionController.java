package com.example.backend.question;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/questions")
public class QuestionController {

    private final QuestionService service;

    public QuestionController(QuestionService service) {
        this.service = service;
    }

    @GetMapping
    public List<QuestionResponse> findAll() {
        return service.findAll().stream().map(QuestionResponse::from).toList();
    }

    @GetMapping("/{id}")
    public QuestionResponse findById(@PathVariable Long id) {
        return QuestionResponse.from(service.findById(id));
    }

    @GetMapping("/event/{eventId}")
    public List<QuestionResponse> findByEvent(@PathVariable Long eventId) {
        return service.findByEvent(eventId).stream().map(QuestionResponse::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public QuestionResponse create(@RequestBody Question question) {
        return QuestionResponse.from(service.create(question));
    }

    @PutMapping("/{id}")
    public QuestionResponse update(@PathVariable Long id, @RequestBody Question question) {
        return QuestionResponse.from(service.update(id, question));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
