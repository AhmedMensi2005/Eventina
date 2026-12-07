package com.example.backend.checkin;

import java.util.List;

public record CheckInPage(List<CheckInResponse> content, int page, int size, long totalElements, int totalPages) { }
