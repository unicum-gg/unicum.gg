-- The competitive rating's published boards: every ranked player of a
-- tournament format, and every clan ranked on its best seven of them. Rebuilt
-- whole each night from the tournament mirror, so nothing here is a source of
-- truth. Written by hand (see AGENTS.md). New tables only, so it is safe ahead
-- of the deploy.
SET lock_timeout = '2s';

CREATE TABLE IF NOT EXISTS "eu_tournament_player_ratings" (
  "format" text NOT NULL,
  "rank" integer NOT NULL,
  "account_id" bigint NOT NULL,
  "nickname" text NOT NULL,
  "clan_id" bigint,
  "rating" integer NOT NULL,
  "peak" integer NOT NULL,
  "matches" integer NOT NULL,
  "wins" integer NOT NULL,
  "last_match_at" timestamp with time zone NOT NULL,
  "last_tournament_id" bigint NOT NULL,
  "last_team_title" text NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "eu_tournament_player_ratings_format_account_id_pk" PRIMARY KEY ("format", "account_id")
);
CREATE INDEX IF NOT EXISTS "eu_tournament_player_ratings_rank_idx" ON "eu_tournament_player_ratings" ("format", "rank");

CREATE TABLE IF NOT EXISTS "eu_tournament_clan_ratings" (
  "format" text NOT NULL,
  "rank" integer NOT NULL,
  "clan_id" bigint NOT NULL,
  "rating" integer NOT NULL,
  "players" integer NOT NULL,
  "lineup" jsonb NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "eu_tournament_clan_ratings_format_clan_id_pk" PRIMARY KEY ("format", "clan_id")
);
CREATE INDEX IF NOT EXISTS "eu_tournament_clan_ratings_rank_idx" ON "eu_tournament_clan_ratings" ("format", "rank");

CREATE TABLE IF NOT EXISTS "na_tournament_player_ratings" (
  "format" text NOT NULL,
  "rank" integer NOT NULL,
  "account_id" bigint NOT NULL,
  "nickname" text NOT NULL,
  "clan_id" bigint,
  "rating" integer NOT NULL,
  "peak" integer NOT NULL,
  "matches" integer NOT NULL,
  "wins" integer NOT NULL,
  "last_match_at" timestamp with time zone NOT NULL,
  "last_tournament_id" bigint NOT NULL,
  "last_team_title" text NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "na_tournament_player_ratings_format_account_id_pk" PRIMARY KEY ("format", "account_id")
);
CREATE INDEX IF NOT EXISTS "na_tournament_player_ratings_rank_idx" ON "na_tournament_player_ratings" ("format", "rank");

CREATE TABLE IF NOT EXISTS "na_tournament_clan_ratings" (
  "format" text NOT NULL,
  "rank" integer NOT NULL,
  "clan_id" bigint NOT NULL,
  "rating" integer NOT NULL,
  "players" integer NOT NULL,
  "lineup" jsonb NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "na_tournament_clan_ratings_format_clan_id_pk" PRIMARY KEY ("format", "clan_id")
);
CREATE INDEX IF NOT EXISTS "na_tournament_clan_ratings_rank_idx" ON "na_tournament_clan_ratings" ("format", "rank");

CREATE TABLE IF NOT EXISTS "asia_tournament_player_ratings" (
  "format" text NOT NULL,
  "rank" integer NOT NULL,
  "account_id" bigint NOT NULL,
  "nickname" text NOT NULL,
  "clan_id" bigint,
  "rating" integer NOT NULL,
  "peak" integer NOT NULL,
  "matches" integer NOT NULL,
  "wins" integer NOT NULL,
  "last_match_at" timestamp with time zone NOT NULL,
  "last_tournament_id" bigint NOT NULL,
  "last_team_title" text NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "asia_tournament_player_ratings_format_account_id_pk" PRIMARY KEY ("format", "account_id")
);
CREATE INDEX IF NOT EXISTS "asia_tournament_player_ratings_rank_idx" ON "asia_tournament_player_ratings" ("format", "rank");

CREATE TABLE IF NOT EXISTS "asia_tournament_clan_ratings" (
  "format" text NOT NULL,
  "rank" integer NOT NULL,
  "clan_id" bigint NOT NULL,
  "rating" integer NOT NULL,
  "players" integer NOT NULL,
  "lineup" jsonb NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "asia_tournament_clan_ratings_format_clan_id_pk" PRIMARY KEY ("format", "clan_id")
);
CREATE INDEX IF NOT EXISTS "asia_tournament_clan_ratings_rank_idx" ON "asia_tournament_clan_ratings" ("format", "rank");
