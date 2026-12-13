package dev.julco.kitchen.activity;

import dev.julco.kitchen.common.NotFoundException;
import dev.julco.kitchen.user.AuthenticatedUser;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Counts active people and households, privacy-first: Kitchen keeps the day of each person's last
 * activity (an MCP tool call or a signed-in site request), and daily counts derived from it. Never
 * who did what, never a log line naming someone.
 *
 * <p>Days are in UTC.
 */
@Service
public class ActivityService {

    /** Length of the history returned by {@link #report}. */
    public static final int REPORT_DAYS = 90;

    private final ActivityRepository activity;
    private final AdminProperties admin;

    /**
     * People already marked active today, so that most requests do not touch the database. Cleared
     * when the day changes: it holds at most one entry per person active today.
     */
    private final Map<UUID, Boolean> markedToday = new ConcurrentHashMap<>();
    private volatile LocalDate markedDay;

    ActivityService(ActivityRepository activity, AdminProperties admin) {
        this.activity = activity;
        this.admin = admin;
    }

    /** Records that this person used Kitchen today. Cheap: writes at most once a day per person. */
    public void recordActivity(AuthenticatedUser user) {
        recordActivity(user.userId(), today());
    }

    void recordActivity(UUID userId, LocalDate today) {
        if (!today.equals(markedDay)) {
            markedToday.clear();
            markedDay = today;
        }
        if (markedToday.putIfAbsent(userId, Boolean.TRUE) == null) {
            try {
                activity.markActive(userId, today);
            } catch (RuntimeException e) {
                // Try again on the person's next request.
                markedToday.remove(userId);
                throw e;
            }
        }
    }

    /**
     * The counts of the last {@link #REPORT_DAYS} days, today's computed now. Only for the admins
     * listed in {@link AdminProperties}; anyone else gets {@link NotFoundException}, as if the
     * report did not exist (CLAUDE.md rule 2).
     */
    public ActivityReport report(AuthenticatedUser user) {
        if (!admin.userIds().contains(user.userId())) {
            throw new NotFoundException();
        }
        LocalDate today = today();
        refreshSnapshot(today);
        return new ActivityReport(activity.findByDayGreaterThanEqualOrderByDayDesc(today.minusDays(REPORT_DAYS - 1))
                .stream()
                .map(DailyActivity::of)
                .toList());
    }

    /**
     * Every hour, today's counts. The run at midnight also closes yesterday's, before people
     * active again today drop out of its windows.
     */
    @Scheduled(cron = "0 0 * * * *", zone = "UTC")
    public void refreshSnapshots() {
        ZonedDateTime now = ZonedDateTime.now(ZoneOffset.UTC);
        if (now.getHour() == 0) {
            refreshSnapshot(now.toLocalDate().minusDays(1));
        }
        refreshSnapshot(now.toLocalDate());
    }

    void refreshSnapshot(LocalDate day) {
        activity.refreshSnapshot(day, day.minusDays(6), day.minusDays(29));
    }

    private static LocalDate today() {
        return LocalDate.now(ZoneOffset.UTC);
    }
}
