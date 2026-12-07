package com.example.backend.checkin;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/** Scoped advice leaves existing auth/registration/ticket error contracts unchanged. */
@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(assignableTypes = CheckInController.class)
public class CheckInExceptionHandler {
    public record Error(String code, String message, CheckInResponse.Attendance checkIn) { }

    @ExceptionHandler(CheckInException.class)
    public ResponseEntity<Error> checkIn(CheckInException exception) {
        return ResponseEntity.status(exception.getStatus()).cacheControl(CacheControl.noStore())
            .body(new Error(exception.getCode(), exception.getMessage(), exception.getCheckIn()));
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class,
        MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Error> invalidRequest(Exception exception) {
        // Binding exceptions can contain the admission credential; do not return/log their messages.
        return ResponseEntity.badRequest().cacheControl(CacheControl.noStore())
            .body(new Error("INVALID_REQUEST", "Invalid check-in request", null));
    }
}
