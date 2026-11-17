package com.example.backend.joinforum;

import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class JoinForumService {

    private final JoinForumRepository repo;

    public JoinForumService(JoinForumRepository repo) {
        this.repo = repo;
    }

    public List<JoinForum> findAll() {
        return repo.findAll();
    }

    public JoinForum findById(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new RuntimeException("JoinForum not found"));
    }

    public JoinForum create(JoinForum joinForum) {
        return repo.save(joinForum);
    }

    public JoinForum update(Long id, JoinForum updatedForum) {
        JoinForum existingForum = findById(id);
        existingForum.setTitle(updatedForum.getTitle());
        return repo.save(existingForum);
    }

    public void delete(Long id) {
        JoinForum forum = findById(id);
        repo.delete(forum);
    }
}