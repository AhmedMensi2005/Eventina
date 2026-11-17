
package com.example.backend.answer;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AnswerRepository extends JpaRepository<Answer, Long> {

    List<Answer> findByRegistrationId(Long registrationId);

    Optional<Answer> findByRegistrationIdAndQuestionId(
        Long registrationId,
        Long questionId
    );
}
