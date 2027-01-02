-- The tournament forecast's track record: every decided 7v7 Onslaught tie as
-- the forecast called it before its tournament began, scored against the
-- result. Rebuilt whole each night with the boards, in the same transaction.
-- Written by hand (see AGENTS.md). New tables only, so it is safe ahead of the
-- deploy. Same realms as the skills (migration 0184).
SET lock_timeout = '2s';

CREATE TABLE IF NOT EXISTS "eu_tournament_forecast_calls" (
  "format" text NOT NULL,
  "tournament_id" bigint NOT NULL,
  "match_uuid" text NOT NULL,
  "team1_chance" double precision NOT NULL,
  "team1_won" boolean NOT NULL,
  "played_at" timestamp with time zone NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "eu_tournament_forecast_calls_pk" PRIMARY KEY ("format", "tournament_id", "match_uuid")
);
CREATE INDEX IF NOT EXISTS "eu_tournament_forecast_calls_played_idx" ON "eu_tournament_forecast_calls" ("format", "played_at");

CREATE TABLE IF NOT EXISTS "na_tournament_forecast_calls" (
  "format" text NOT NULL,
  "tournament_id" bigint NOT NULL,
  "match_uuid" text NOT NULL,
  "team1_chance" double precision NOT NULL,
  "team1_won" boolean NOT NULL,
  "played_at" timestamp with time zone NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "na_tournament_forecast_calls_pk" PRIMARY KEY ("format", "tournament_id", "match_uuid")
);
CREATE INDEX IF NOT EXISTS "na_tournament_forecast_calls_played_idx" ON "na_tournament_forecast_calls" ("format", "played_at");

CREATE TABLE IF NOT EXISTS "asia_tournament_forecast_calls" (
  "format" text NOT NULL,
  "tournament_id" bigint NOT NULL,
  "match_uuid" text NOT NULL,
  "team1_chance" double precision NOT NULL,
  "team1_won" boolean NOT NULL,
  "played_at" timestamp with time zone NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "asia_tournament_forecast_calls_pk" PRIMARY KEY ("format", "tournament_id", "match_uuid")
);
CREATE INDEX IF NOT EXISTS "asia_tournament_forecast_calls_played_idx" ON "asia_tournament_forecast_calls" ("format", "played_at");

