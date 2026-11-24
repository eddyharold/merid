import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

export const areaType = pgEnum("area_type", [
  "country",
  "region",
  "income_group",
  "world",
  "other_aggregate",
]);
export const direction = pgEnum("direction", ["higher_better", "lower_better", "neutral"]);
export const unit = pgEnum("unit", [
  "percent",
  "usd_ppp",
  "usd",
  "count",
  "years",
  "per_100",
  "per_1000",
  "index",
  "ugm3",
  "tonnes_per_capita",
]);
export const runStatus = pgEnum("run_status", [
  "running",
  "staged",
  "published",
  "rejected",
  "superseded",
  "failed",
]);
export const newsType = pgEnum("news_type", [
  "new_data",
  "rank_change",
  "milestone",
  "record",
  "neighbor_overtake",
  "regional_lead",
  "revision",
]);
export const newsStatus = pgEnum("news_status", ["staged", "published", "hidden"]);
export const socialPlatform = pgEnum("social_platform", ["telegram", "bluesky", "mastodon"]);
export const postStatus = pgEnum("post_status", ["pending", "posted", "failed"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const areas = pgTable(
  "areas",
  {
    code: text("code").primaryKey(),
    iso2: text("iso2"),
    name: text("name").notNull(),
    type: areaType("type").notNull(),
    regionCode: text("region_code").references((): AnyPgColumn => areas.code),
    incomeCode: text("income_code").references((): AnyPgColumn => areas.code),
    capitalLat: doublePrecision("capital_lat"),
    capitalLng: doublePrecision("capital_lng"),
    ...timestamps,
  },
  (table) => [
    index("areas_type_idx").on(table.type),
    index("areas_region_idx").on(table.regionCode),
  ],
);

export const borders = pgTable(
  "borders",
  {
    areaCode: text("area_code")
      .notNull()
      .references(() => areas.code),
    neighborCode: text("neighbor_code")
      .notNull()
      .references(() => areas.code),
  },
  (table) => [primaryKey({ columns: [table.areaCode, table.neighborCode] })],
);

export const sourceDatabases = pgTable("source_databases", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  license: text("license").notNull(),
  url: text("url"),
});

export const themes = pgTable("themes", {
  id: text("id").primaryKey(),
  sortOrder: smallint("sort_order").notNull(),
});

export const indicators = pgTable("indicators", {
  id: text("id").primaryKey(),
  data360Id: text("data360_id").notNull().unique(),
  databaseId: text("database_id")
    .notNull()
    .references(() => sourceDatabases.id),
  themeId: text("theme_id")
    .notNull()
    .references(() => themes.id),
  direction: direction("direction").notNull(),
  unit: unit("unit").notNull(),
  decimals: smallint("decimals").notNull().default(1),
  weight: real("weight").notNull().default(0.5),
  thresholds: doublePrecision("thresholds").array().notNull().default([]),
  minCoverage: smallint("min_coverage").notNull().default(100),
  rangeMin: doublePrecision("range_min"),
  rangeMax: doublePrecision("range_max"),
  ageCode: text("age_code").notNull().default("_T"),
  sexCode: text("sex_code").notNull().default("_T"),
  urbanisationCode: text("urbanisation_code").notNull().default("_T"),
  isActive: boolean("is_active").notNull().default(true),
  definition: text("definition"),
  sourceNote: text("source_note"),
  metadataFetchedAt: timestamp("metadata_fetched_at", { withTimezone: true }),
  ...timestamps,
});

export const ingestionRuns = pgTable(
  "ingestion_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    status: runStatus("status").notNull().default("running"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    rowsFetched: integer("rows_fetched").notNull().default(0),
    rowsChanged: integer("rows_changed").notNull().default(0),
    warnings: jsonb("warnings").$type<string[]>().notNull().default([]),
    error: text("error"),
    gitRef: text("git_ref"),
  },
  (table) => [index("runs_status_idx").on(table.status, table.startedAt)],
);

export const observations = pgTable(
  "observations",
  {
    indicatorId: text("indicator_id")
      .notNull()
      .references(() => indicators.id),
    areaCode: text("area_code")
      .notNull()
      .references(() => areas.code),
    year: smallint("year").notNull(),
    value: doublePrecision("value").notNull(),
    obsStatus: text("obs_status"),
    lastRunId: uuid("last_run_id")
      .notNull()
      .references(() => ingestionRuns.id),
    ...timestamps,
  },
  (table) => [
    primaryKey({ columns: [table.indicatorId, table.areaCode, table.year] }),
    index("obs_area_idx").on(table.areaCode, table.indicatorId, table.year),
  ],
);

export const observationRevisions = pgTable(
  "observation_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    indicatorId: text("indicator_id")
      .notNull()
      .references(() => indicators.id),
    areaCode: text("area_code")
      .notNull()
      .references(() => areas.code),
    year: smallint("year").notNull(),
    oldValue: doublePrecision("old_value").notNull(),
    newValue: doublePrecision("new_value").notNull(),
    runId: uuid("run_id")
      .notNull()
      .references(() => ingestionRuns.id),
    detectedAt: timestamp("detected_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("rev_lookup_idx").on(table.indicatorId, table.areaCode, table.year)],
);

export const indicatorStats = pgTable(
  "indicator_stats",
  {
    runId: uuid("run_id")
      .notNull()
      .references(() => ingestionRuns.id, { onDelete: "cascade" }),
    indicatorId: text("indicator_id")
      .notNull()
      .references(() => indicators.id),
    areaCode: text("area_code")
      .notNull()
      .references(() => areas.code),
    latestYear: smallint("latest_year"),
    latestValue: doublePrecision("latest_value"),
    isStale: boolean("is_stale").notNull().default(false),
    rank: smallint("rank"),
    rankTotal: smallint("rank_total"),
    regionRank: smallint("region_rank"),
    change1y: doublePrecision("change_1y"),
    change5y: doublePrecision("change_5y"),
    change10y: doublePrecision("change_10y"),
    changeKind: text("change_kind"),
    groupWorld: doublePrecision("group_world"),
    groupRegion: doublePrecision("group_region"),
    groupIncome: doublePrecision("group_income"),
    groupNeighbors: doublePrecision("group_neighbors"),
    groupSimilar: doublePrecision("group_similar"),
    neighborsBehind: smallint("neighbors_behind"),
    neighborsTotal: smallint("neighbors_total"),
    isRecord: boolean("is_record").notNull().default(false),
  },
  (table) => [
    primaryKey({ columns: [table.runId, table.indicatorId, table.areaCode] }),
    index("stats_rank_idx").on(table.runId, table.indicatorId, table.rank),
  ],
);

export const similarAreas = pgTable(
  "similar_areas",
  {
    runId: uuid("run_id")
      .notNull()
      .references(() => ingestionRuns.id, { onDelete: "cascade" }),
    areaCode: text("area_code")
      .notNull()
      .references(() => areas.code),
    similarCode: text("similar_code")
      .notNull()
      .references(() => areas.code),
    position: smallint("position").notNull(),
  },
  (table) => [primaryKey({ columns: [table.runId, table.areaCode, table.similarCode] })],
);

export const newsItems = pgTable(
  "news_items",
  {
    id: text("id").primaryKey(),
    type: newsType("type").notNull(),
    areaCode: text("area_code").references(() => areas.code),
    regionCode: text("region_code").references(() => areas.code),
    indicatorId: text("indicator_id")
      .notNull()
      .references(() => indicators.id),
    year: smallint("year").notNull(),
    score: real("score").notNull(),
    params: jsonb("params").$type<Record<string, string | number>>().notNull(),
    runId: uuid("run_id")
      .notNull()
      .references(() => ingestionRuns.id),
    status: newsStatus("status").notNull().default("staged"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("news_feed_idx").on(table.status, table.publishedAt),
    index("news_area_idx").on(table.areaCode, table.status, table.publishedAt),
  ],
);

export const socialPosts = pgTable(
  "social_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    newsId: text("news_id")
      .notNull()
      .references(() => newsItems.id),
    platform: socialPlatform("platform").notNull(),
    locale: text("locale").notNull(),
    status: postStatus("status").notNull().default("pending"),
    externalId: text("external_id"),
    error: text("error"),
    postedAt: timestamp("posted_at", { withTimezone: true }),
  },
  (table) => [unique("social_once").on(table.newsId, table.platform, table.locale)],
);
