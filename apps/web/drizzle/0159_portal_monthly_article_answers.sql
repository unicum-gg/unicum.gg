-- Whether a monthly calendar entry's article answers: null until it has been
-- asked, false on a 404 (an article still in draft, or one Wargaming took
-- down), true once it answers. The page and the Discord events link the
-- article only when true. Written by hand (see AGENTS.md). Additive and
-- nullable, so it is safe ahead of the deploy.
SET lock_timeout = '2s';
ALTER TABLE "eu_portal_monthly_events" ADD COLUMN IF NOT EXISTS "article_answers" boolean;
ALTER TABLE "na_portal_monthly_events" ADD COLUMN IF NOT EXISTS "article_answers" boolean;
ALTER TABLE "asia_portal_monthly_events" ADD COLUMN IF NOT EXISTS "article_answers" boolean;
