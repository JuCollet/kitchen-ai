package dev.julco.kitchen.activity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

/**
 * The number of active people and households on one day (UTC), over the windows of 1, 7 and 30
 * days ending on that day. Counts only: nobody can be identified from a snapshot. Written by
 * {@link ActivityRepository#refreshSnapshot}, read-only here.
 */
@Entity
@Table(name = "activity_snapshot")
public class ActivitySnapshot {

    @Id
    private LocalDate day;

    @Column(name = "users_1d", nullable = false)
    private int users1d;

    @Column(name = "users_7d", nullable = false)
    private int users7d;

    @Column(name = "users_30d", nullable = false)
    private int users30d;

    @Column(name = "households_1d", nullable = false)
    private int households1d;

    @Column(name = "households_7d", nullable = false)
    private int households7d;

    @Column(name = "households_30d", nullable = false)
    private int households30d;

    @Column(nullable = false)
    private Instant computedAt;

    protected ActivitySnapshot() {}

    public LocalDate getDay() {
        return day;
    }

    public int getUsers1d() {
        return users1d;
    }

    public int getUsers7d() {
        return users7d;
    }

    public int getUsers30d() {
        return users30d;
    }

    public int getHouseholds1d() {
        return households1d;
    }

    public int getHouseholds7d() {
        return households7d;
    }

    public int getHouseholds30d() {
        return households30d;
    }

    public Instant getComputedAt() {
        return computedAt;
    }
}
