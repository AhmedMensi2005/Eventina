package com.example.backend.joinforum;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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