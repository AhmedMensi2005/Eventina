package com.example.backend.config.demo;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Encodes the shared demo password once: hashing 65 accounts one by one would be slow. */
@Component
class DemoPassword {

    private final PasswordEncoder passwordEncoder;
    private String hash;

    DemoPassword(PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
    }

    synchronized String hash() {
        if (hash == null) {
            hash = passwordEncoder.encode(DemoConstants.PASSWORD);
        }
        return hash;
    }
}
