
package com.example.backend.joinforum;

import com.example.backend.event.Event;
import jakarta.persistence.*;

@Entity
@Table(name = "join_forums")
public class JoinForum {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String title;

    @OneToOne
    @JoinColumn(name = "event_id", unique = true)
    private Event event;

    public JoinForum() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public Event getEvent() {
        return event;
    }

    public void setEvent(Event event) {
        this.event = event;
    }
}
