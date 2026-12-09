package com.example.backend.joinforum;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/join-forums")
public class JoinForumController {

    private final JoinForumService service;

    public JoinForumController(JoinForumService service) {
        this.service = service;
    }

    @GetMapping
    public List<JoinForum> findAll() {
        return service.findAll();
    }

    @GetMapping("/event/{eventId}")
public JoinForumResponse findByEventId(@PathVariable Long eventId) {
    return JoinForumResponse.from(service.findByEventId(eventId));
}

    @GetMapping("/{id}")
    public JoinForum findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public JoinForum create(@RequestBody JoinForum joinForum) {
        return service.create(joinForum);
    }

    @PutMapping("/{id}")
    public JoinForum update(@PathVariable Long id, @RequestBody JoinForum updatedForum) {
        return service.update(id, updatedForum);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}