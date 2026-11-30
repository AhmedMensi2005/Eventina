
package com.example.backend.user;

import com.example.backend.registration.EventRegistration;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "participants")
@DiscriminatorValue("PARTICIPANT")
public class Participant extends User {

    // Add participant-specific attributes here later

    @OneToMany(mappedBy = "participant")
    private List<EventRegistration> registrations = new ArrayList<>();

    public List<EventRegistration> getRegistrations() {
        return registrations;
    }

    public void setRegistrations(List<EventRegistration> registrations) {
        this.registrations = registrations;
    }
}
