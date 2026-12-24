CREATE TABLE IF NOT EXISTS "eu_premium_shop_vehicles" (
  "tank_id" integer PRIMARY KEY NOT NULL,
  "tag" text NOT NULL,
  "on_sale" boolean NOT NULL,
  "shop_url" text,
  "link_checked_at" timestamp with time zone,
  "first_seen_at" timestamp with time zone NOT NULL,
  "last_seen_at" timestamp with time zone NOT NULL
);
CREATE TABLE IF NOT EXISTS "na_premium_shop_vehicles" (
  "tank_id" integer PRIMARY KEY NOT NULL,
  "tag" text NOT NULL,
  "on_sale" boolean NOT NULL,
  "shop_url" text,
  "link_checked_at" timestamp with time zone,
  "first_seen_at" timestamp with time zone NOT NULL,
  "last_seen_at" timestamp with time zone NOT NULL
);
CREATE TABLE IF NOT EXISTS "asia_premium_shop_vehicles" (
  "tank_id" integer PRIMARY KEY NOT NULL,
  "tag" text NOT NULL,
  "on_sale" boolean NOT NULL,
  "shop_url" text,
  "link_checked_at" timestamp with time zone,
  "first_seen_at" timestamp with time zone NOT NULL,
  "last_seen_at" timestamp with time zone NOT NULL
);
CREATE TABLE IF NOT EXISTS "cn_premium_shop_vehicles" (
  "tank_id" integer PRIMARY KEY NOT NULL,
  "tag" text NOT NULL,
  "on_sale" boolean NOT NULL,
  "shop_url" text,
  "link_checked_at" timestamp with time zone,
  "first_seen_at" timestamp with time zone NOT NULL,
  "last_seen_at" timestamp with time zone NOT NULL
);
CREATE TABLE IF NOT EXISTS "ru_premium_shop_vehicles" (
  "tank_id" integer PRIMARY KEY NOT NULL,
  "tag" text NOT NULL,
  "on_sale" boolean NOT NULL,
  "shop_url" text,
  "link_checked_at" timestamp with time zone,
  "first_seen_at" timestamp with time zone NOT NULL,
  "last_seen_at" timestamp with time zone NOT NULL
);
