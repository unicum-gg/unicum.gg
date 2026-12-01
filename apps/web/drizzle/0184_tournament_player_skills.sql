-- The competitive rating's skill estimates, for every account the nightly pass
-- tracks rather than only the ranked ones: a win probability on an upcoming
-- match needs the mean and the variance of every player on both rosters,
-- including those too new to be on the board. Rebuilt whole each night with
-- the boards, in the same transaction. Written by hand (see AGENTS.md). New
-- tables only, so it is safe ahead of the deploy.
SET lock_timeout = '2s';

CREATE TABLE IF NOT EXISTS "eu_tournament_player_skills" (
  "format" text NOT NULL,
  "account_id" bigint NOT NULL,
  "mu" double precision NOT NULL,
  "s2" double precision NOT NULL,
  "matches" integer NOT NULL,
  "last_match_at" timestamp with time zone NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "eu_tournament_player_skills_format_account_id_pk" PRIMARY KEY ("format", "account_id")
);

CREATE TABLE IF NOT EXISTS "na_tournament_player_skills" (
  "format" text NOT NULL,
  "account_id" bigint NOT NULL,
  "mu" double precision NOT NULL,
  "s2" double precision NOT NULL,
  "matches" integer NOT NULL,
  "last_match_at" timestamp with time zone NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "na_tournament_player_skills_format_account_id_pk" PRIMARY KEY ("format", "account_id")
);

CREATE TABLE IF NOT EXISTS "asia_tournament_player_skills" (
  "format" text NOT NULL,
  "account_id" bigint NOT NULL,
  "mu" double precision NOT NULL,
  "s2" double precision NOT NULL,
  "matches" integer NOT NULL,
  "last_match_at" timestamp with time zone NOT NULL,
  "computed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "asia_tournament_player_skills_format_account_id_pk" PRIMARY KEY ("format", "account_id")
);
