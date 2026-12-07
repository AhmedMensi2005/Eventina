package com.example.backend.checkin;

import org.springframework.http.HttpStatus;

public class CheckInException extends RuntimeException {
    private final HttpStatus status;
    private final String code;
    private final CheckInResponse.Attendance checkIn;

    CheckInException(HttpStatus status, String code, String message) {
        this(status, code, message, null);
    }

    CheckInException(HttpStatus status, String code, String message, CheckInResponse.Attendance checkIn) {
        super(message);
        this.status = status;
        this.code = code;
        this.checkIn = checkIn;
    }

    public HttpStatus getStatus() { return status; }
    public String getCode() { return code; }
    public CheckInResponse.Attendance getCheckIn() { return checkIn; }
}
