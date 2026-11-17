
package com.example.backend.joinforum;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface JoinForumRepository extends JpaRepository<JoinForum, Long> {

    Optional<JoinForum> findByEvent_Id(Long eventId);
}
