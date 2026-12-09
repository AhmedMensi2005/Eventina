
package com.example.backend.event;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.CascadeType;
import com.example.backend.company.Company;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "events")
public class Event {

    public enum EventStatus {
        DRAFT,
        PUBLISHED,
        CANCELLED
    }

    public enum Privacy {
        PUBLIC,
        PRIVATE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "why_meet", columnDefinition = "TEXT")
    private String whyMeet;

    @OneToMany(
        mappedBy = "event",
        cascade = CascadeType.ALL,
        orphanRemoval = true
    )
    @OrderBy("position ASC, id ASC")
    private List<EventObjective> objectives = new ArrayList<>();

    @Column(nullable = false, length = 100)
    private String categorie;

    @Column(nullable = false)
    private String location;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl = "/images/eventina-logo.svg";

    @Column(name = "starts_at", nullable = false)
    private LocalDateTime startsAt;

    @Column(name = "ends_at", nullable = false)
    private LocalDateTime endsAt;

    @Column(nullable = false)
    private Integer capacity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EventStatus status = EventStatus.DRAFT;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Privacy privacy = Privacy.PUBLIC;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "manager_id")
    private Manager manager;

    @ManyToMany
    @JoinTable(
        name = "event_organizers",
        joinColumns = @JoinColumn(name = "event_id"),
        inverseJoinColumns = @JoinColumn(name = "organizer_id")
    )
    private List<Organizer> organizers = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    public Event() {
    }

    // =========================
    // ID
    // =========================

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    // =========================
    // TITLE
    // =========================

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    // =========================
    // DESCRIPTION
    // =========================

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    // =========================
    // WHY MEET
    // =========================

    public String getWhyMeet() {
        return whyMeet;
    }

    public void setWhyMeet(String whyMeet) {
        this.whyMeet = whyMeet;
    }

    // =========================
    // OBJECTIVES
    // =========================

    @JsonProperty("objectives")
    public List<EventObjective> getObjectives() {
        return objectives;
    }

    @JsonProperty("objectives")
    public void setObjectives(List<EventObjective> objectives) {

        // Copier la liste avant de modifier la collection actuelle.
        List<EventObjective> newObjectives =
            objectives == null
                ? new ArrayList<>()
                : new ArrayList<>(objectives);

        // Détacher les anciens objectifs.
        for (EventObjective objective : this.objectives) {
            objective.setEvent(null);
        }

        // Supprimer les anciennes associations.
        this.objectives.clear();

        // Ajouter les nouveaux objectifs.
        int index = 0;

        for (EventObjective objective : newObjectives) {
            if (objective == null) {
                continue;
            }

            objective.setId(null);
            objective.setEvent(this);

            if (objective.getPosition() == null) {
                objective.setPosition(index);
            }

            this.objectives.add(objective);
            index++;
        }
    }

    public void replaceObjectives(List<EventObjective> newObjectives) {
        setObjectives(newObjectives);
    }

    // =========================
    // CATEGORY
    // =========================

    public String getCategorie() {
        return categorie;
    }

    public void setCategorie(String categorie) {
        this.categorie = categorie;
    }

    // =========================
    // LOCATION
    // =========================

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    // =========================
    // IMAGE
    // =========================

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    // =========================
    // START DATE
    // =========================

    public LocalDateTime getStartsAt() {
        return startsAt;
    }

    public void setStartsAt(LocalDateTime startsAt) {
        this.startsAt = startsAt;
    }

    // =========================
    // END DATE
    // =========================

    public LocalDateTime getEndsAt() {
        return endsAt;
    }

    public void setEndsAt(LocalDateTime endsAt) {
        this.endsAt = endsAt;
    }

    // =========================
    // CAPACITY
    // =========================

    public Integer getCapacity() {
        return capacity;
    }

    public void setCapacity(Integer capacity) {
        this.capacity = capacity;
    }

    // =========================
    // STATUS
    // =========================

    public EventStatus getStatus() {
        return status;
    }

    public void setStatus(EventStatus status) {
        this.status = status;
    }

    // =========================
    // PRIVACY
    // =========================

    public Privacy getPrivacy() {
        return privacy;
    }

    public void setPrivacy(Privacy privacy) {
        this.privacy = privacy;
    }

    public Manager getManager() {
        return manager;
    }

    public void setManager(Manager manager) {
        this.manager = manager;
    }

    public  List<Organizer> getOrganizers() {
        return organizers;
    }

    public void setOrganizers(List<Organizer> organizers) {
        this.organizers = organizers;
    }

    public void addOrganizer(Organizer organizer) {
        if (organizer != null && !organizers.contains(organizer)) {
            organizers.add(organizer);

            if (!organizer.getEvents().contains(this)) {
                organizer.getEvents().add(this);
            }
        }
    }

    public void removeOrganizer(Organizer organizer) {
        if (organizer != null && organizers.remove(organizer)) {
            organizer.getEvents().remove(this);
        }
    }

    public void clearOrganizers() {
        for (Organizer organizer : new ArrayList<>(organizers)) {
            removeOrganizer(organizer);
        }
    }

    public Company getCompany() {
        return company;
    }

    public void setCompany(Company company) {
        if (this.company == company) {
            return;
        }

        Company oldCompany = this.company;
        this.company = company;

        if (oldCompany != null) {
            oldCompany.getEvents().remove(this);
        }

        if (company != null && !company.getEvents().contains(this)) {
            company.getEvents().add(this);
        }
    }
}
