package com.example.backend.notification;

/** SMTP boundary, replaceable with a mock in tests. */
interface AcceptanceEmailSender {
    void send(AcceptanceEmailDelivery delivery);
}
