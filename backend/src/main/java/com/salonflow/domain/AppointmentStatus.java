package com.salonflow.domain;

public enum AppointmentStatus {
    PENDING,
    CONFIRMED,
    REJECTED,
    COMPLETED,
    CANCELLED;

    /**
     * Returns true if this status blocks the time slot from being booked by another customer.
     */
    public boolean occupiesSlot() {
        return this == PENDING || this == CONFIRMED;
    }
}
