package dev.julco.kitchen.activity;

import java.util.List;

/** The daily counts of the last {@link ActivityService#REPORT_DAYS} days, most recent first (today included). */
public record ActivityReport(List<DailyActivity> days) {}
