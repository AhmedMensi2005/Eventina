package com.example.backend.notification;

/** Rendered email bodies: a plain-text alternative and its HTML version. */
record EmailContent(String plain, String html) {
    @Override
    public String toString() {
        return "EmailContent[redacted]";
    }
}
