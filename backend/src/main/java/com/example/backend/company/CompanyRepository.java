
package com.example.backend.company;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyRepository
        extends JpaRepository<Company, Long> {

    Optional<Company> findByEmail(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);
}
