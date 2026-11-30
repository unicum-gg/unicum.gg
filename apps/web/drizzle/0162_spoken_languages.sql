-- The languages a supporter says they speak, added to the ones inferred from
-- their clan history on every surface that names a player's languages (the
-- profile, the language boards, the marks board, the recruitment pages).
-- A list, one entry allowed today (MAX_SPOKEN_LANGUAGES). Honoured only while
-- the subscription is active.
--
-- Additive ALTER only, written by hand (see AGENTS.md).
ALTER TABLE support_profile
  ADD COLUMN IF NOT EXISTS spoken_languages text[] NOT NULL DEFAULT '{}';
