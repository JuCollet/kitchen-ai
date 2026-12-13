-- Browser sessions (KITCHEN_SESSION cookie) stored in PostgreSQL instead of the API's memory, so a
-- restart or a redeploy no longer signs everyone out (decision of 13 December 2026).
--
-- Spring Session JDBC's own schema for PostgreSQL (spring-session-jdbc 4.1,
-- org/springframework/session/jdbc/schema-postgresql.sql), unchanged: the library writes these
-- tables and columns itself. Times are epoch milliseconds (bigint), as the library expects, not
-- timestamptz.
--
-- spring_session: one row per session. principal_name is the Kitchen user id once signed in
-- (never an email or a name). Expired rows are deleted every hour (spring.session.jdbc.cleanup-cron).
create table spring_session (
    primary_id            char(36)     not null,
    session_id            char(36)     not null,
    creation_time         bigint       not null,
    last_access_time      bigint       not null,
    max_inactive_interval int          not null,
    expiry_time           bigint       not null,
    principal_name        varchar(100),
    constraint spring_session_pk primary key (primary_id)
);

create unique index spring_session_ix1 on spring_session (session_id);
create index spring_session_ix2 on spring_session (expiry_time);
create index spring_session_ix3 on spring_session (principal_name);

-- The session's attributes (security context, saved authorization requests, passkey challenges),
-- serialized by Java serialization. Deleted with their session.
create table spring_session_attributes (
    session_primary_id char(36)     not null,
    attribute_name     varchar(200) not null,
    attribute_bytes    bytea        not null,
    constraint spring_session_attributes_pk primary key (session_primary_id, attribute_name),
    constraint spring_session_attributes_fk foreign key (session_primary_id)
        references spring_session (primary_id) on delete cascade
);
