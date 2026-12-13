-- Counting active users, privacy-first (decision of 13 December 2026).
--
-- Only the day of each person's last activity is kept: an MCP tool call or a signed-in site
-- request. It is written at most once a day per person, never a history of who did what and when,
-- and it goes away with the account (it lives on app_user).
alter table app_user add column last_active_on date;

create index app_user_last_active_on_idx on app_user (last_active_on);

-- Daily counts, refreshed every hour for the current day (UTC). Counts only: no user or household
-- ids, so the history can be kept without holding personal data.
-- users_7d: people active in the 7 days ending on that day (the day included); households: those
-- with at least one active member in the same window.
create table activity_snapshot (
    day            date        primary key,
    users_1d       integer     not null,
    users_7d       integer     not null,
    users_30d      integer     not null,
    households_1d  integer     not null,
    households_7d  integer     not null,
    households_30d integer     not null,
    computed_at    timestamptz not null
);
