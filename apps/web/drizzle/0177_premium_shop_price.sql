-- The shop's own price, where the shop publishes one (China's does, through its
-- product list; Wargaming's three realms only through their shop's protocol).
ALTER TABLE "eu_premium_shop_vehicles" ADD COLUMN IF NOT EXISTS "price" numeric(10, 2), ADD COLUMN IF NOT EXISTS "currency" text;
ALTER TABLE "na_premium_shop_vehicles" ADD COLUMN IF NOT EXISTS "price" numeric(10, 2), ADD COLUMN IF NOT EXISTS "currency" text;
ALTER TABLE "asia_premium_shop_vehicles" ADD COLUMN IF NOT EXISTS "price" numeric(10, 2), ADD COLUMN IF NOT EXISTS "currency" text;
ALTER TABLE "cn_premium_shop_vehicles" ADD COLUMN IF NOT EXISTS "price" numeric(10, 2), ADD COLUMN IF NOT EXISTS "currency" text;
ALTER TABLE "ru_premium_shop_vehicles" ADD COLUMN IF NOT EXISTS "price" numeric(10, 2), ADD COLUMN IF NOT EXISTS "currency" text;
