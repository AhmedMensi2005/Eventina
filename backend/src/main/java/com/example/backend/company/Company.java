
package com.example.backend.company;

import com.example.backend.event.Event;
import com.example.backend.image.ImageKind;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "companies")
public class Company {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(unique = true)
    private String email;

    @Column(length = 2048)
    private String logoUrl;

    // Random name of the uploaded logo; null when there is none. It wins over the older logoUrl.
    @Column(name = "logo_key", length = 36)
    private String logoKey;

    // Optional: companies created before categories existed keep null.
    @Enumerated(EnumType.STRING)
    private CompanyCategory category;

    @OneToMany(mappedBy = "company")
    private List<Admin> admins = new ArrayList<>();

    @OneToMany(mappedBy = "company")
    private List<Manager> managers = new ArrayList<>();

    @OneToMany(mappedBy = "company")
    private List<Organizer> organizers = new ArrayList<>();

    // One company can have many events
    @OneToMany(mappedBy = "company")
    private List<Event> events = new ArrayList<>();

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public void setLogoUrl(String logoUrl) {
        this.logoUrl = logoUrl;
    }

    public String getLogoKey() {
        return logoKey;
    }

    public void setLogoKey(String logoKey) {
        this.logoKey = logoKey;
    }

    /** The logo to show: the uploaded one, otherwise the older address, otherwise null. */
    public String displayLogo() {
        return logoKey != null ? ImageKind.LOGO.urlOf(logoKey) : logoUrl;
    }

    public CompanyCategory getCategory() {
        return category;
    }

    public void setCategory(CompanyCategory category) {
        this.category = category;
    }

    public List<Admin> getAdmins() {
        return admins;
    }

    public List<Manager> getManagers() {
        return managers;
    }

    public List<Organizer> getOrganizers() {
        return organizers;
    }

    public List<Event> getEvents() {
        return events;
    }

    public void addEvent(Event event) {
        if (event != null && !events.contains(event)) {
            event.setCompany(this);
        }
    }

    public void removeEvent(Event event) {
        if (event != null && events.contains(event)) {
            events.remove(event);
            if (event.getCompany() == this) {
                event.setCompany(null);
            }
        }
    }
}
