CREATE TYPE "public"."area_type" AS ENUM('country', 'region', 'income_group', 'world', 'other_aggregate');--> statement-breakpoint
CREATE TYPE "public"."direction" AS ENUM('higher_better', 'lower_better', 'neutral');--> statement-breakpoint
CREATE TYPE "public"."news_status" AS ENUM('staged', 'published', 'hidden');--> statement-breakpoint
CREATE TYPE "public"."news_type" AS ENUM('new_data', 'rank_change', 'milestone', 'record', 'neighbor_overtake', 'regional_lead', 'revision');--> statement-breakpoint
CREATE TYPE "public"."post_status" AS ENUM('pending', 'posted', 'failed');--> statement-breakpoint
CREATE TYPE "public"."run_status" AS ENUM('running', 'staged', 'published', 'rejected', 'superseded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."social_platform" AS ENUM('telegram', 'bluesky', 'mastodon');--> statement-breakpoint
CREATE TYPE "public"."unit" AS ENUM('percent', 'usd_ppp', 'usd', 'count', 'years', 'per_100', 'per_1000', 'index', 'ugm3', 'tonnes_per_capita');--> statement-breakpoint
CREATE TABLE "areas" (
	"code" text PRIMARY KEY NOT NULL,
	"iso2" text,
	"name" text NOT NULL,
	"type" "area_type" NOT NULL,
	"region_code" text,
	"income_code" text,
	"capital_lat" double precision,
	"capital_lng" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "borders" (
	"area_code" text NOT NULL,
	"neighbor_code" text NOT NULL,
	CONSTRAINT "borders_area_code_neighbor_code_pk" PRIMARY KEY("area_code","neighbor_code")
);
--> statement-breakpoint
CREATE TABLE "indicator_stats" (
	"run_id" uuid NOT NULL,
	"indicator_id" text NOT NULL,
	"area_code" text NOT NULL,
	"latest_year" smallint,
	"latest_value" double precision,
	"is_stale" boolean DEFAULT false NOT NULL,
	"rank" smallint,
	"rank_total" smallint,
	"region_rank" smallint,
	"change_1y" double precision,
	"change_5y" double precision,
	"change_10y" double precision,
	"change_kind" text,
	"group_world" double precision,
	"group_region" double precision,
	"group_income" double precision,
	"group_neighbors" double precision,
	"group_similar" double precision,
	"neighbors_behind" smallint,
	"neighbors_total" smallint,
	"is_record" boolean DEFAULT false NOT NULL,
	CONSTRAINT "indicator_stats_run_id_indicator_id_area_code_pk" PRIMARY KEY("run_id","indicator_id","area_code")
);
--> statement-breakpoint
CREATE TABLE "indicators" (
	"id" text PRIMARY KEY NOT NULL,
	"data360_id" text NOT NULL,
	"database_id" text NOT NULL,
	"theme_id" text NOT NULL,
	"direction" "direction" NOT NULL,
	"unit" "unit" NOT NULL,
	"decimals" smallint DEFAULT 1 NOT NULL,
	"weight" real DEFAULT 0.5 NOT NULL,
	"thresholds" double precision[] DEFAULT '{}' NOT NULL,
	"min_coverage" smallint DEFAULT 100 NOT NULL,
	"range_min" double precision,
	"range_max" double precision,
	"age_code" text DEFAULT '_T' NOT NULL,
	"sex_code" text DEFAULT '_T' NOT NULL,
	"urbanisation_code" text DEFAULT '_T' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"definition" text,
	"source_note" text,
	"metadata_fetched_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "indicators_data360_id_unique" UNIQUE("data360_id")
);
--> statement-breakpoint
CREATE TABLE "ingestion_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "run_status" DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"published_at" timestamp with time zone,
	"rows_fetched" integer DEFAULT 0 NOT NULL,
	"rows_changed" integer DEFAULT 0 NOT NULL,
	"warnings" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"error" text,
	"git_ref" text
);
--> statement-breakpoint
CREATE TABLE "news_items" (
	"id" text PRIMARY KEY NOT NULL,
	"type" "news_type" NOT NULL,
	"area_code" text,
	"indicator_id" text NOT NULL,
	"year" smallint NOT NULL,
	"score" real NOT NULL,
	"params" jsonb NOT NULL,
	"run_id" uuid NOT NULL,
	"status" "news_status" DEFAULT 'staged' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "observation_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"indicator_id" text NOT NULL,
	"area_code" text NOT NULL,
	"year" smallint NOT NULL,
	"old_value" double precision NOT NULL,
	"new_value" double precision NOT NULL,
	"run_id" uuid NOT NULL,
	"detected_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "observations" (
	"indicator_id" text NOT NULL,
	"area_code" text NOT NULL,
	"year" smallint NOT NULL,
	"value" double precision NOT NULL,
	"obs_status" text,
	"last_run_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "observations_indicator_id_area_code_year_pk" PRIMARY KEY("indicator_id","area_code","year")
);
--> statement-breakpoint
CREATE TABLE "similar_areas" (
	"run_id" uuid NOT NULL,
	"area_code" text NOT NULL,
	"similar_code" text NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "similar_areas_run_id_area_code_similar_code_pk" PRIMARY KEY("run_id","area_code","similar_code")
);
--> statement-breakpoint
CREATE TABLE "social_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"news_id" text NOT NULL,
	"platform" "social_platform" NOT NULL,
	"locale" text NOT NULL,
	"status" "post_status" DEFAULT 'pending' NOT NULL,
	"external_id" text,
	"error" text,
	"posted_at" timestamp with time zone,
	CONSTRAINT "social_once" UNIQUE("news_id","platform","locale")
);
--> statement-breakpoint
CREATE TABLE "source_databases" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"license" text NOT NULL,
	"url" text
);
--> statement-breakpoint
CREATE TABLE "themes" (
	"id" text PRIMARY KEY NOT NULL,
	"sort_order" smallint NOT NULL
);
--> statement-breakpoint
ALTER TABLE "areas" ADD CONSTRAINT "areas_region_code_areas_code_fk" FOREIGN KEY ("region_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "areas" ADD CONSTRAINT "areas_income_code_areas_code_fk" FOREIGN KEY ("income_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "borders" ADD CONSTRAINT "borders_area_code_areas_code_fk" FOREIGN KEY ("area_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "borders" ADD CONSTRAINT "borders_neighbor_code_areas_code_fk" FOREIGN KEY ("neighbor_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicator_stats" ADD CONSTRAINT "indicator_stats_run_id_ingestion_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicator_stats" ADD CONSTRAINT "indicator_stats_indicator_id_indicators_id_fk" FOREIGN KEY ("indicator_id") REFERENCES "public"."indicators"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicator_stats" ADD CONSTRAINT "indicator_stats_area_code_areas_code_fk" FOREIGN KEY ("area_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicators" ADD CONSTRAINT "indicators_database_id_source_databases_id_fk" FOREIGN KEY ("database_id") REFERENCES "public"."source_databases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicators" ADD CONSTRAINT "indicators_theme_id_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."themes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_items" ADD CONSTRAINT "news_items_area_code_areas_code_fk" FOREIGN KEY ("area_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_items" ADD CONSTRAINT "news_items_indicator_id_indicators_id_fk" FOREIGN KEY ("indicator_id") REFERENCES "public"."indicators"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_items" ADD CONSTRAINT "news_items_run_id_ingestion_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observation_revisions" ADD CONSTRAINT "observation_revisions_indicator_id_indicators_id_fk" FOREIGN KEY ("indicator_id") REFERENCES "public"."indicators"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observation_revisions" ADD CONSTRAINT "observation_revisions_area_code_areas_code_fk" FOREIGN KEY ("area_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observation_revisions" ADD CONSTRAINT "observation_revisions_run_id_ingestion_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observations" ADD CONSTRAINT "observations_indicator_id_indicators_id_fk" FOREIGN KEY ("indicator_id") REFERENCES "public"."indicators"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observations" ADD CONSTRAINT "observations_area_code_areas_code_fk" FOREIGN KEY ("area_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observations" ADD CONSTRAINT "observations_last_run_id_ingestion_runs_id_fk" FOREIGN KEY ("last_run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "similar_areas" ADD CONSTRAINT "similar_areas_run_id_ingestion_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "similar_areas" ADD CONSTRAINT "similar_areas_area_code_areas_code_fk" FOREIGN KEY ("area_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "similar_areas" ADD CONSTRAINT "similar_areas_similar_code_areas_code_fk" FOREIGN KEY ("similar_code") REFERENCES "public"."areas"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_news_id_news_items_id_fk" FOREIGN KEY ("news_id") REFERENCES "public"."news_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "areas_type_idx" ON "areas" USING btree ("type");--> statement-breakpoint
CREATE INDEX "areas_region_idx" ON "areas" USING btree ("region_code");--> statement-breakpoint
CREATE INDEX "stats_rank_idx" ON "indicator_stats" USING btree ("run_id","indicator_id","rank");--> statement-breakpoint
CREATE INDEX "runs_status_idx" ON "ingestion_runs" USING btree ("status","started_at");--> statement-breakpoint
CREATE INDEX "news_feed_idx" ON "news_items" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "news_area_idx" ON "news_items" USING btree ("area_code","status","published_at");--> statement-breakpoint
CREATE INDEX "rev_lookup_idx" ON "observation_revisions" USING btree ("indicator_id","area_code","year");--> statement-breakpoint
CREATE INDEX "obs_area_idx" ON "observations" USING btree ("area_code","indicator_id","year");