package dev.julco.kitchen.activity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import dev.julco.kitchen.HouseholdFixture;
import dev.julco.kitchen.McpTestClient;
import dev.julco.kitchen.TestcontainersConfiguration;
import dev.julco.kitchen.common.Language;
import dev.julco.kitchen.household.HouseholdMember;
import dev.julco.kitchen.household.MemberRole;
import dev.julco.kitchen.user.AppUser;
import jakarta.persistence.EntityManager;
import java.sql.Date;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

/**
 * Active users: what counts as activity, the daily counts, and the admin-only report, which
 * carries counts and nothing that identifies a person or a household.
 */
@SpringBootTest(properties = "kitchen.admin.user-ids=" + ActivityTest.ADMIN)
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ActivityTest {

    static final String ADMIN = "01900000-0000-7000-8000-00000000ad01";

    /** Far in the past: rows other tests leave behind (today's activity) stay out of its windows. */
    static final LocalDate DAY = LocalDate.of(2001, 1, 31);

    @Autowired MockMvc mvc;
    @Autowired EntityManager em;
    @Autowired JWKSource<SecurityContext> jwkSource;
    @Autowired ActivityService activity;

    McpTestClient mcp;
    HouseholdFixture a;
    HouseholdFixture b;

    @BeforeEach
    void createTwoHouseholds() {
        mcp = new McpTestClient(mvc, jwkSource);
        a = HouseholdFixture.create(em, "Alice");
        b = HouseholdFixture.create(em, "Bob");
    }

    private static RequestPostProcessor signedIn(UUID userId) {
        return oidcLogin().idToken(token -> token.subject(userId.toString()));
    }

    private UUID user(String name) {
        AppUser user = new AppUser(name.toLowerCase() + "-" + UUID.randomUUID() + "@example.test", name, Language.EN);
        em.persist(user);
        em.flush();
        return user.getId();
    }

    private LocalDate lastActiveOn(UUID userId) {
        em.flush();
        Object day = em.createNativeQuery("select last_active_on from app_user where id = :id")
                .setParameter("id", userId)
                .getSingleResult();
        return day == null ? null : day instanceof Date date ? date.toLocalDate() : (LocalDate) day;
    }

    private static LocalDate today() {
        return LocalDate.now(ZoneOffset.UTC);
    }

    @Test
    void the_last_active_day_only_moves_forward() {
        activity.recordActivity(a.userId(), DAY);
        assertThat(lastActiveOn(a.userId())).isEqualTo(DAY);

        activity.recordActivity(a.userId(), DAY.minusDays(5));
        assertThat(lastActiveOn(a.userId())).isEqualTo(DAY);

        activity.recordActivity(a.userId(), DAY.plusDays(1));
        assertThat(lastActiveOn(a.userId())).isEqualTo(DAY.plusDays(1));
    }

    @Test
    void snapshots_count_people_and_households_over_1_7_and_30_days() {
        UUID alicePartner = user("Carol");
        em.persist(new HouseholdMember(a.householdId(), alicePartner, MemberRole.MEMBER));
        UUID withoutHousehold = user("Dan");
        UUID longGone = user("Eve");
        em.flush();

        activity.recordActivity(longGone, DAY.minusDays(30));
        activity.recordActivity(withoutHousehold, DAY.minusDays(29));
        activity.recordActivity(alicePartner, DAY.minusDays(10));
        activity.recordActivity(b.userId(), DAY.minusDays(6));
        activity.recordActivity(a.userId(), DAY);
        activity.refreshSnapshot(DAY);
        // Refreshing replaces the day's counts.
        activity.refreshSnapshot(DAY);

        Object[] row = (Object[]) em.createNativeQuery("""
                        select users_1d, users_7d, users_30d, households_1d, households_7d, households_30d
                        from activity_snapshot where day = :day""")
                .setParameter("day", DAY)
                .getSingleResult();
        assertThat(List.of(row).stream().map(value -> ((Number) value).intValue()).toList())
                .containsExactly(1, 2, 4, 1, 2, 2);
    }

    @Test
    void a_signed_in_site_request_counts_the_person_as_active() throws Exception {
        assertThat(lastActiveOn(a.userId())).isNull();
        mvc.perform(get("/api/me").with(signedIn(a.userId()))).andExpect(status().isOk());
        assertThat(lastActiveOn(a.userId())).isEqualTo(today());
    }

    @Test
    void a_tool_call_counts_the_person_as_active_but_listing_tools_does_not() throws Exception {
        UUID withoutHousehold = user("Dan");

        mcp.rpc(withoutHousehold, "tools/list", "{}").andExpect(status().isOk());
        assertThat(lastActiveOn(withoutHousehold)).isNull();

        mcp.call(withoutHousehold, "get_pantry", "{}");
        assertThat(lastActiveOn(withoutHousehold)).isEqualTo(today());

        mcp.call(b.userId(), "ping", "{}");
        assertThat(lastActiveOn(b.userId())).isEqualTo(today());
        assertThat(lastActiveOn(a.userId())).isNull();
    }

    @Test
    void the_admin_reads_counts_and_nothing_that_identifies_anyone() throws Exception {
        mvc.perform(get("/api/me").with(signedIn(a.userId()))).andExpect(status().isOk());

        mvc.perform(get("/api/admin/activity").with(signedIn(UUID.fromString(ADMIN))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.days[0].day").value(today().toString()))
                .andExpect(jsonPath("$.days[0].users1d").value(greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.days[0].households1d").value(greaterThanOrEqualTo(1)))
                .andExpect(content().string(not(containsString("Alice"))))
                .andExpect(content().string(not(containsString("example.test"))))
                .andExpect(content().string(not(containsString(a.userId().toString()))))
                .andExpect(content().string(not(containsString(a.householdId().toString()))));
    }

    @Test
    void anyone_else_gets_a_404_or_a_401() throws Exception {
        // A member of another household (A/B), and a person with no household at all: not found,
        // exactly like an unknown resource.
        mvc.perform(get("/api/admin/activity").with(signedIn(b.userId())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("not_found"));
        mvc.perform(get("/api/admin/activity").with(signedIn(user("Dan"))))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/activity")).andExpect(status().isUnauthorized());
    }
}
