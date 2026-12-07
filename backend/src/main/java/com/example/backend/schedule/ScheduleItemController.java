package com.example.backend.schedule;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/events/{eventId}/schedule")
public class ScheduleItemController {

    private final ScheduleItemService scheduleItemService;

    // Spring supplies the service that manages schedule activities.
    public ScheduleItemController(ScheduleItemService scheduleItemService) {
        this.scheduleItemService = scheduleItemService;
    }

    // Return all activities for the selected event in chronological order.
    @GetMapping
    public List<ScheduleItemResponse> getSchedule(@PathVariable("eventId") Long eventId) {
        return scheduleItemService.getSchedule(eventId).stream()
                .map(item -> toResponse(eventId, item))
                .toList();
    }

    // Return one activity belonging to the selected event.
    @GetMapping("/{itemId}")
    public ScheduleItemResponse getScheduleItem(
            @PathVariable("eventId") Long eventId,
            @PathVariable("itemId") Long itemId) {
        return toResponse(eventId, scheduleItemService.getScheduleItem(eventId, itemId));
    }

    // Create an activity and return 201 with its URL in the Location header.
    @PostMapping
    public ResponseEntity<ScheduleItemResponse> createScheduleItem(
            @PathVariable("eventId") Long eventId,
            @RequestBody ScheduleItemRequest request) {
        ScheduleItem createdItem = scheduleItemService.createScheduleItem(eventId, toItem(request));
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{itemId}")
                .buildAndExpand(createdItem.getId())
                .toUri();
        return ResponseEntity.created(location).body(toResponse(eventId, createdItem));
    }

    // Replace an activity's editable fields and return the updated activity.
    @PutMapping("/{itemId}")
    public ScheduleItemResponse updateScheduleItem(
            @PathVariable("eventId") Long eventId,
            @PathVariable("itemId") Long itemId,
            @RequestBody ScheduleItemRequest request) {
        ScheduleItem updatedItem = scheduleItemService
                .updateScheduleItem(eventId, itemId, toItem(request));
        return toResponse(eventId, updatedItem);
    }

    // Delete the selected activity and return 204 without a response body.
    @DeleteMapping("/{itemId}")
    public ResponseEntity<Void> deleteScheduleItem(
            @PathVariable("eventId") Long eventId,
            @PathVariable("itemId") Long itemId) {
        scheduleItemService.deleteScheduleItem(eventId, itemId);
        return ResponseEntity.noContent().build();
    }

    // Convert the editable JSON fields into the input expected by the service.
    private ScheduleItem toItem(ScheduleItemRequest request) {
        ScheduleItem item = new ScheduleItem();
        item.setTitle(request.title());
        item.setDescription(request.description());
        item.setStartsAt(request.startsAt());
        item.setEndsAt(request.endsAt());
        return item;
    }

    // Return activity details without serializing the associated Event entity.
    private ScheduleItemResponse toResponse(Long eventId, ScheduleItem item) {
        return new ScheduleItemResponse(item.getId(), eventId, item.getTitle(),
                item.getDescription(), item.getStartsAt(), item.getEndsAt());
    }

    // Fields accepted when creating or editing an activity.
    public record ScheduleItemRequest(
            String title,
            String description,
            LocalDateTime startsAt,
            LocalDateTime endsAt) {
    }

    // Fields returned to the frontend for each activity.
    public record ScheduleItemResponse(
            Long id,
            Long eventId,
            String title,
            String description,
            LocalDateTime startsAt,
            LocalDateTime endsAt) {
    }
}
