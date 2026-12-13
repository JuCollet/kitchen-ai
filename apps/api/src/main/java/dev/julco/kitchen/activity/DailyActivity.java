package dev.julco.kitchen.activity;

import java.time.LocalDate;

/**
 * Active people and households on {@code day} (UTC): over that day alone, the 7 days and the 30
 * days ending on it.
 */
public record DailyActivity(
        LocalDate day,
        int users1d,
        int users7d,
        int users30d,
        int households1d,
        int households7d,
        int households30d) {

    static DailyActivity of(ActivitySnapshot snapshot) {
        return new DailyActivity(
                snapshot.getDay(),
                snapshot.getUsers1d(),
                snapshot.getUsers7d(),
                snapshot.getUsers30d(),
                snapshot.getHouseholds1d(),
                snapshot.getHouseholds7d(),
                snapshot.getHouseholds30d());
    }
}
