-- The two pools the clan finder and the clanless board read, one table each per
-- region, both rewritten whole every hour.
--
-- *_clan_recruitment: every clan with room for one more, described by its
-- ACTIVE members (medians of each rating, the win rate and the 30-day rhythm)
-- plus its 30-day Stronghold battles. Ridden by the top-clans cron.
--
-- *_clanless_players: every account playing without a clan, with the language
-- inferred from its past clans, the clan it last left (and when), and its
-- career battles in the clan modes. Ridden by the top-players cron.
--
-- Additive CREATE TABLE only, written by hand (see AGENTS.md).
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu','na','asia'] LOOP
    EXECUTE format($f$
      CREATE TABLE IF NOT EXISTS %I_clan_recruitment (
        clan_id bigint PRIMARY KEY,
        tag text NOT NULL,
        name text NOT NULL,
        color text NOT NULL,
        emblem text,
        languages text[] NOT NULL DEFAULT '{}',
        members_count integer NOT NULL,
        active_members integer NOT NULL,
        wn7 real,
        wn8 real,
        wnx real,
        pr real,
        wtr real,
        winrate real,
        battles_30d real,
        stronghold_battles_30d integer NOT NULL DEFAULT 0,
        computed_at timestamptz NOT NULL DEFAULT now()
      )
    $f$, r);
    EXECUTE format($f$
      CREATE INDEX IF NOT EXISTS %I_clan_recruitment_languages_idx
        ON %I_clan_recruitment USING gin (languages)
    $f$, r, r);
    EXECUTE format($f$
      CREATE TABLE IF NOT EXISTS %I_clanless_players (
        account_id bigint PRIMARY KEY,
        nickname text NOT NULL,
        battles integer NOT NULL,
        battles_30d integer NOT NULL,
        winrate real,
        wn7 real,
        wn8 real,
        wnx real,
        pr real,
        wtr real,
        last_battle_at timestamptz,
        languages text[] NOT NULL DEFAULT '{}',
        last_clan_tag text,
        last_clan_color text,
        last_clan_left_at timestamptz,
        skirmish_battles integer NOT NULL DEFAULT 0,
        advances_battles integer NOT NULL DEFAULT 0,
        clan_wars_battles integer NOT NULL DEFAULT 0,
        computed_at timestamptz NOT NULL DEFAULT now()
      )
    $f$, r);
    EXECUTE format($f$
      CREATE INDEX IF NOT EXISTS %I_clanless_players_languages_idx
        ON %I_clanless_players USING gin (languages)
    $f$, r, r);
  END LOOP;
END $$;
