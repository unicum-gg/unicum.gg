-- The vehicle catalogue for the two realms being brought up one section at a
-- time: RU (Lesta) and CN (360). Only this table, deliberately. Both regions
-- hold the `Encyclopedia` capability alone, and the catalogue is the only
-- thing it reads, so none of the other per-region tables are created here.
--
-- Written by hand rather than by `drizzle-kit generate`: the schema declares
-- these through a `makeVehiclesTable(region)` factory, which drizzle-kit's AST
-- analyzer cannot see, so a generated diff would propose dropping every
-- per-region table instead of adding these two.
--
-- Columns, types, nullability and defaults are a copy of `eu_vehicles` and of
-- the `makeVehiclesTable` declaration, which agree column for column.

CREATE TABLE IF NOT EXISTS "ru_vehicles" (
  "tank_id" integer PRIMARY KEY NOT NULL,
  "tier" integer NOT NULL,
  "type" text NOT NULL,
  "nation" text NOT NULL,
  "name" text NOT NULL,
  "short_name" text NOT NULL,
  "tag" text NOT NULL,
  "is_premium" boolean NOT NULL,
  "is_wheeled" boolean NOT NULL,
  "is_gift" boolean NOT NULL,
  "is_reward" boolean DEFAULT false NOT NULL,
  "role" text,
  "is_common_test" boolean DEFAULT false NOT NULL,
  "is_hidden" boolean DEFAULT false NOT NULL,
  "variant" text,
  "small_icon" text,
  "contour_icon" text,
  "big_icon" text,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "cn_vehicles" (
  "tank_id" integer PRIMARY KEY NOT NULL,
  "tier" integer NOT NULL,
  "type" text NOT NULL,
  "nation" text NOT NULL,
  "name" text NOT NULL,
  "short_name" text NOT NULL,
  "tag" text NOT NULL,
  "is_premium" boolean NOT NULL,
  "is_wheeled" boolean NOT NULL,
  "is_gift" boolean NOT NULL,
  "is_reward" boolean DEFAULT false NOT NULL,
  "role" text,
  "is_common_test" boolean DEFAULT false NOT NULL,
  "is_hidden" boolean DEFAULT false NOT NULL,
  "variant" text,
  "small_icon" text,
  "contour_icon" text,
  "big_icon" text,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
