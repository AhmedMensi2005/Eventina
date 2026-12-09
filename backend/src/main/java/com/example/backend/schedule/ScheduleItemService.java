package com.example.backend.schedule;

import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.event.EventStaffAccess;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class ScheduleItemService {

    private final ScheduleItemRepository scheduleItemRepository;
    private final EventRepository eventRepository;
    private final EventStaffAccess eventStaffAccess;

    // Spring supplies the repositories and the access rule used by this service.
    public ScheduleItemService(
            ScheduleItemRepository scheduleItemRepository,
            EventRepository eventRepository,
            EventStaffAccess eventStaffAccess) {
        this.scheduleItemRepository = scheduleItemRepository;
        this.eventRepository = eventRepository;
        this.eventStaffAccess = eventStaffAccess;
    }

    // Check that the user may read this event's schedule, then return it in time order.
    @Transactional(readOnly = true)
    public List<ScheduleItem> getSchedule(Long eventId) {
        requireReadAccess(eventId);
        return scheduleItemRepository.findByEventIdOrderByStartsAtAsc(eventId);
    }

    // Schedule of a published public event for anyone; any other event looks missing.
    @Transactional(readOnly = true)
    public List<ScheduleItem> getPublicSchedule(Long eventId) {
        Event event = findEvent(eventId);
        if (event.getStatus() != Event.EventStatus.PUBLISHED
                || event.getPrivacy() != Event.Privacy.PUBLIC) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found");
        }
        return scheduleItemRepository.findByEventIdOrderByStartsAtAsc(eventId);
    }

    // Return one activity belonging to the selected event.
    @Transactional(readOnly = true)
    public ScheduleItem getScheduleItem(Long eventId, Long itemId) {
        if (eventId == null) {
            throw badRequest("Event ID is required");
        }
        if (itemId == null) {
            throw badRequest("Schedule item ID is required");
        }
        requireReadAccess(eventId);
        return scheduleItemRepository.findByIdAndEventId(itemId, eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Schedule item not found"));
    }

    // Validate and save a new activity linked to the selected event.
    public ScheduleItem createScheduleItem(Long eventId, ScheduleItem input) {
        Event event = eventStaffAccess.requireManage(eventId);
        validateItem(event, input, null);

        // Use the event from the URL and a new database-generated ID.
        ScheduleItem item = new ScheduleItem();
        item.setEvent(event);
        item.setTitle(input.getTitle());
        item.setDescription(input.getDescription());
        item.setStartsAt(input.getStartsAt());
        item.setEndsAt(input.getEndsAt());
        return scheduleItemRepository.save(item);
    }

    // Validate changes and update an activity without changing its ID or event.
    public ScheduleItem updateScheduleItem(Long eventId, Long itemId, ScheduleItem input) {
        eventStaffAccess.requireManage(eventId);
        ScheduleItem existingItem = getScheduleItem(eventId, itemId);
        validateItem(existingItem.getEvent(), input, itemId);

        existingItem.setTitle(input.getTitle());
        existingItem.setDescription(input.getDescription());
        existingItem.setStartsAt(input.getStartsAt());
        existingItem.setEndsAt(input.getEndsAt());
        return scheduleItemRepository.save(existingItem);
    }

    // Delete an activity after checking that it belongs to the selected event.
    public void deleteScheduleItem(Long eventId, Long itemId) {
        eventStaffAccess.requireManage(eventId);
        ScheduleItem item = getScheduleItem(eventId, itemId);
        scheduleItemRepository.delete(item);
    }

    // Published public events are open to every signed-in user; all others only to company staff.
    private void requireReadAccess(Long eventId) {
        Event event = findEvent(eventId);
        if (event.getStatus() != Event.EventStatus.PUBLISHED
                || event.getPrivacy() != Event.Privacy.PUBLIC) {
            eventStaffAccess.requireStaff(eventId);
        }
    }

    // Find the event or return a 404 error if it does not exist.
    private Event findEvent(Long eventId) {
        if (eventId == null) {
            throw badRequest("Event ID is required");
        }

        return eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Event not found"));
    }

    // Check required fields, event boundaries, and overlaps, excluding the item being edited.
    private void validateItem(Event event, ScheduleItem input, Long excludedItemId) {
        if (input == null) {
            throw badRequest("Schedule item is required");
        }
        if (input.getTitle() == null || input.getTitle().isBlank()) {
            throw badRequest("Title is required");
        }
        if (input.getTitle().length() > 150) {
            throw badRequest("Title must not exceed 150 characters");
        }
        if (input.getStartsAt() == null || input.getEndsAt() == null) {
            throw badRequest("Start and end dates are required");
        }
        if (!input.getEndsAt().isAfter(input.getStartsAt())) {
            throw badRequest("End date must be after start date");
        }
        if (event.getStartsAt() == null || event.getEndsAt() == null) {
            throw badRequest("The event must have start and end dates");
        }
        if (input.getStartsAt().isBefore(event.getStartsAt())
                || input.getEndsAt().isAfter(event.getEndsAt())) {
            throw badRequest("Activity must be within the event's dates and times");
        }

        List<ScheduleItem> activities = scheduleItemRepository
                .findByEventIdOrderByStartsAtAsc(event.getId());

        for (ScheduleItem activity : activities) {
            // Editing an activity must not compare it against itself.
            if (excludedItemId != null && excludedItemId.equals(activity.getId())) {
                continue;
            }
            // Touching boundaries are allowed: 09:00-10:00 followed by 10:00-11:00.
            if (input.getStartsAt().isBefore(activity.getEndsAt())
                    && input.getEndsAt().isAfter(activity.getStartsAt())) {
                throw badRequest("Activity overlaps another schedule item");
            }
        }
    }

    // Build a 400 error for invalid input.
    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
