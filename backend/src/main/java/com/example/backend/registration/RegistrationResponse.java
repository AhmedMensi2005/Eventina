
package com.example.backend.registration;

import java.time.LocalDateTime;

public class RegistrationResponse {

    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    private String status;
    private LocalDateTime registeredAt;

    public RegistrationResponse(
            Long id,
            String firstName,
            String lastName,
            String email,
            String status,
            LocalDateTime registeredAt) {

        this.id = id;
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.status = status;
        this.registeredAt = registeredAt;
    }

    public Long getId() {
        return id;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public String getEmail() {
        return email;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getRegisteredAt() {
        return registeredAt;
    }
}
