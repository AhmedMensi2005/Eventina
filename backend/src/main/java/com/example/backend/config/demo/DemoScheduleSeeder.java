package com.example.backend.config.demo;

import java.util.List;

import org.springframework.stereotype.Component;

import com.example.backend.config.demo.DemoEventSeeder.SeededEvent;
import com.example.backend.config.demo.DemoEvents.Session;
import com.example.backend.schedule.ScheduleItem;
import com.example.backend.schedule.ScheduleItemRepository;

/** Creates the schedule of every demo event; the description carries the speaker line. */
@Component
class DemoScheduleSeeder {

    private final ScheduleItemRepository items;

    DemoScheduleSeeder(ScheduleItemRepository items) {
        this.items = items;
    }

    void seed(List<SeededEvent> events) {
        events.forEach(this::seed);
    }

    private void seed(SeededEvent seeded) {
        for (Session session : seeded.spec().timing().sessions()) {
            ScheduleItem item = new ScheduleItem();
            item.setEvent(seeded.event());
            item.setTitle(session.title());
            item.setDescription(session.speaker());
            item.setStartsAt(seeded.event().getStartsAt().plusMinutes(session.offsetMinutes()));
            item.setEndsAt(item.getStartsAt().plusMinutes(session.durationMinutes()));
            items.save(item);
        }
    }
}
