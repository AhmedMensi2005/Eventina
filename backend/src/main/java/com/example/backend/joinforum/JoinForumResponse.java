package com.example.backend.joinforum;

/** What a signed-in user sees of an event's join form: no staff, company or event data. */
public record JoinForumResponse(Long id, String title, EventRef event) {

    public record EventRef(Long id) {
    }

    public static JoinForumResponse from(JoinForum forum) {
        return new JoinForumResponse(forum.getId(), forum.getTitle(), new EventRef(forum.getEvent().getId()));
    }
}
