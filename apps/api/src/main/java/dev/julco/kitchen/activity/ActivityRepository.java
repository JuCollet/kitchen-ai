package dev.julco.kitchen.activity;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * Activity of people (their last active day) and the daily counts derived from it. Not household
 * data: a person's day is only written from their own id, taken from the session or token, and
 * only counts are ever read back.
 */
public interface ActivityRepository extends Repository<ActivitySnapshot, LocalDate> {

    /**
     * Moves the person's last active day forward to {@code today}, never backward. Writes nothing
     * when it is already {@code today}.
     *
     * @return 1 when the day changed, else 0
     */
    @Modifying
    @Transactional
    @Query(nativeQuery = true, value = """
            update app_user set last_active_on = :today
            where id = :userId and (last_active_on is null or last_active_on < :today)""")
    int markActive(@Param("userId") UUID userId, @Param("today") LocalDate today);

    /**
     * Computes the counts of the windows ending on {@code day} and stores them in that day's
     * snapshot, replacing the previous ones. Each window is {@code [from, day]}: a person who has
     * been active again since {@code day} is no longer counted, so only today's snapshot (and
     * yesterday's, at midnight) gives exact numbers. People without a household count as users,
     * not as households.
     */
    @Modifying
    @Transactional
    @Query(nativeQuery = true, value = """
            insert into activity_snapshot (day, users_1d, users_7d, users_30d,
                                           households_1d, households_7d, households_30d, computed_at)
            select :day,
                   count(*) filter (where u.last_active_on >= :day),
                   count(*) filter (where u.last_active_on >= :from7),
                   count(*),
                   count(distinct m.household_id) filter (where u.last_active_on >= :day),
                   count(distinct m.household_id) filter (where u.last_active_on >= :from7),
                   count(distinct m.household_id),
                   now()
            from app_user u
            left join household_member m on m.user_id = u.id
            where u.last_active_on between :from30 and :day
            on conflict (day) do update set
                users_1d = excluded.users_1d,
                users_7d = excluded.users_7d,
                users_30d = excluded.users_30d,
                households_1d = excluded.households_1d,
                households_7d = excluded.households_7d,
                households_30d = excluded.households_30d,
                computed_at = excluded.computed_at""")
    int refreshSnapshot(@Param("day") LocalDate day, @Param("from7") LocalDate from7, @Param("from30") LocalDate from30);

    /** Snapshots from {@code from} on, most recent first. */
    List<ActivitySnapshot> findByDayGreaterThanEqualOrderByDayDesc(LocalDate from);
}
