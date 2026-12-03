
package com.example.backend.answer;

import java.util.List;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/answers")
@CrossOrigin(origins = {
    "http://localhost:3000",
    "http://localhost:3001"
})
public class AnswerController {

    private final AnswerService answerService;

    public AnswerController(AnswerService answerService) {
        this.answerService = answerService;
    }

    @PostMapping("/registration/{registrationId}")
    public ResponseEntity<String> submitAnswers(
            @PathVariable Long registrationId,
            @RequestBody List<AnswerRequest> requests) {

        answerService.submitAnswers(registrationId, requests);

        return ResponseEntity.status(HttpStatus.CREATED)
            .body("Answers submitted successfully.");
    }

    @GetMapping("/registration/{registrationId}")
    public ResponseEntity<List<AnswerResponse>> getAnswers(
            @PathVariable Long registrationId) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(answerService.getAnswersByRegistration(registrationId));
    }
}
