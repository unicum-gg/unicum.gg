-- China realm: the 123 per-region tables, generated from the live EU ones
-- (pg_dump --schema-only, prefix rewritten) rather than by drizzle-kit, which
-- cannot see tables built by the makeXxxTable(region) factories.
--
-- Nothing here touches an existing table, so none of it waits on a lock. The
-- one statement that did, an ALTER on the pre-existing cn_vehicles, is split
-- into the next migration: it was first written at the top of this file and
-- sat five minutes behind the nightly backup's 2h42 transaction, which also
-- queues every later reader of that table behind it. lock_timeout is set all
-- the same, so a surprise fails in ten seconds instead of blocking the realm.

SET lock_timeout = '10s';

CREATE TABLE public.cn_battle_loadouts (
    started_at timestamp with time zone NOT NULL,
    arena_unique_id text NOT NULL,
    vehicle_id bigint NOT NULL,
    life smallint NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    field_mods_packed bigint[]
)
PARTITION BY RANGE (started_at);

CREATE TABLE public.cn_battle_loadouts_default (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battles (
    arena_unique_id text NOT NULL,
    started_at timestamp with time zone NOT NULL,
    map_name text NOT NULL,
    battle_type integer NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] NOT NULL,
    vehicles jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
)
PARTITION BY RANGE (started_at);

CREATE TABLE public.cn_battles_default (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battle_hits (
    arena_unique_id text NOT NULL,
    started_at timestamp with time zone NOT NULL,
    map_name text NOT NULL,
    battle_type smallint NOT NULL,
    gameplay_id text NOT NULL,
    at real NOT NULL,
    victim_id bigint NOT NULL,
    attacker_id bigint NOT NULL,
    team smallint NOT NULL,
    tank_id integer NOT NULL,
    vehicle_class text NOT NULL,
    "left" real NOT NULL,
    top real NOT NULL,
    damage integer NOT NULL,
    fatal boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_battle_loadouts_2026_09 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2026_10 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2026_11 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2026_12 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_01 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_02 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_03 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_04 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_05 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_06 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_07 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_08 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_09 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_10 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_11 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2027_12 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2028_01 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2028_02 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2028_03 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2028_04 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2028_05 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2028_06 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2028_07 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2028_08 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_loadouts_2028_09 (
    started_at timestamp with time zone CONSTRAINT cn_battle_loadouts_started_at_not_null NOT NULL,
    arena_unique_id text CONSTRAINT cn_battle_loadouts_arena_unique_id_not_null NOT NULL,
    vehicle_id bigint CONSTRAINT cn_battle_loadouts_vehicle_id_not_null NOT NULL,
    life smallint CONSTRAINT cn_battle_loadouts_life_not_null NOT NULL,
    account_id bigint,
    tank_id bigint,
    client_version text,
    source smallint CONSTRAINT cn_battle_loadouts_source_not_null NOT NULL,
    opt_devices text[],
    devices_triple text,
    boosters text[],
    consumables text[],
    crew_skills text[],
    crew_role_skills text[],
    premium_shell_share real,
    shells_loaded integer,
    crew jsonb,
    shells jsonb,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battle_loadouts_created_at_not_null NOT NULL,
    field_mods_packed bigint[]
);

CREATE TABLE public.cn_battle_spots (
    arena_unique_id text NOT NULL,
    started_at timestamp with time zone NOT NULL,
    map_name text NOT NULL,
    battle_type smallint NOT NULL,
    gameplay_id text NOT NULL,
    vehicle_id bigint NOT NULL,
    team smallint NOT NULL,
    tank_id integer NOT NULL,
    vehicle_class text NOT NULL,
    settled_at real NOT NULL,
    "left" real NOT NULL,
    top real NOT NULL,
    damage integer NOT NULL,
    kills smallint NOT NULL,
    survived boolean NOT NULL,
    won boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_battles_2026_09 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2026_10 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2026_11 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2026_12 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_01 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_02 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_03 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_04 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_05 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_06 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_07 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_08 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_09 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_10 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_11 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2027_12 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2028_01 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2028_02 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2028_03 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2028_04 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2028_05 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2028_06 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2028_07 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2028_08 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_battles_2028_09 (
    arena_unique_id text CONSTRAINT cn_battles_arena_unique_id_not_null NOT NULL,
    started_at timestamp with time zone CONSTRAINT cn_battles_started_at_not_null NOT NULL,
    map_name text CONSTRAINT cn_battles_map_name_not_null NOT NULL,
    battle_type integer CONSTRAINT cn_battles_battle_type_not_null NOT NULL,
    gameplay_id text,
    duration integer,
    winner_team integer,
    finish_reason integer,
    client_version text,
    server text,
    player_ids bigint[] CONSTRAINT cn_battles_player_ids_not_null NOT NULL,
    vehicles jsonb CONSTRAINT cn_battles_vehicles_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT cn_battles_created_at_not_null NOT NULL,
    reported_by bigint[] DEFAULT '{}'::bigint[] CONSTRAINT cn_battles_reported_by_not_null NOT NULL,
    personal jsonb,
    replay_key text,
    replay_stored_at timestamp with time zone,
    replay_by bigint
);

CREATE TABLE public.cn_clan_boost_discord (
    clan_id bigint NOT NULL,
    guild_id text NOT NULL,
    channel_id text NOT NULL,
    guild_name text DEFAULT ''::text NOT NULL,
    channel_name text DEFAULT ''::text NOT NULL,
    set_by_user_id text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_clan_boost_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    clan_id bigint NOT NULL,
    workflow_id uuid,
    workflow_name text DEFAULT ''::text NOT NULL,
    reserve_type text NOT NULL,
    reserve_name text NOT NULL,
    reserve_level integer NOT NULL,
    percent integer,
    online_count integer NOT NULL,
    activated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_clan_boost_workflow (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    clan_id bigint NOT NULL,
    owner_user_id text NOT NULL,
    owner_account_id bigint NOT NULL,
    name text DEFAULT ''::text NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    timezone text DEFAULT 'Europe/Paris'::text NOT NULL,
    days smallint DEFAULT 127 NOT NULL,
    window_start integer NOT NULL,
    window_end integer NOT NULL,
    min_online integer DEFAULT 10 NOT NULL,
    reserves jsonb DEFAULT '[]'::jsonb NOT NULL,
    status text DEFAULT 'ok'::text NOT NULL,
    last_error text,
    last_online_count integer,
    last_checked_at timestamp with time zone,
    last_activated_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    owner_name text DEFAULT ''::text NOT NULL
);

CREATE TABLE public.cn_clan_members (
    clan_id bigint CONSTRAINT cn_clan_members_clan_id_not_null1 NOT NULL,
    account_id bigint CONSTRAINT cn_clan_members_account_id_not_null1 NOT NULL,
    name text CONSTRAINT cn_clan_members_name_not_null1 NOT NULL,
    role text CONSTRAINT cn_clan_members_role_not_null1 NOT NULL,
    role_localized text CONSTRAINT cn_clan_members_role_localized_not_null1 NOT NULL,
    role_rank integer CONSTRAINT cn_clan_members_role_rank_not_null1 NOT NULL,
    days_in_clan integer CONSTRAINT cn_clan_members_days_in_clan_not_null1 NOT NULL,
    last_battle_time timestamp with time zone,
    personal_rating integer,
    overall_battles integer,
    overall_wins_pct real,
    overall_damage_per_battle real,
    overall_exp_per_battle real,
    overall_frags_per_battle real,
    overall_battles_per_day real,
    d28_battles integer,
    d28_wins_pct real,
    d28_damage_per_battle real,
    d28_exp_per_battle real,
    d28_frags_per_battle real,
    d28_battles_per_day real,
    refreshed_at timestamp with time zone DEFAULT now() CONSTRAINT cn_clan_members_refreshed_at_not_null1 NOT NULL
);

CREATE TABLE public.cn_clan_name_history (
    id integer NOT NULL,
    clan_id bigint NOT NULL,
    tag text NOT NULL,
    name text NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE SEQUENCE public.cn_clan_name_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.cn_clan_name_history_id_seq OWNED BY public.cn_clan_name_history.id;

CREATE TABLE public.cn_clan_ratings (
    metric text NOT NULL,
    clan_id bigint NOT NULL,
    tag text NOT NULL,
    name text NOT NULL,
    color text NOT NULL,
    emblem text,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    members_count integer NOT NULL,
    rated_members_count integer NOT NULL,
    avg_value numeric NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    rank integer,
    winrate real
);

CREATE TABLE public.cn_clan_recent_events (
    clan_id bigint CONSTRAINT cn_clan_recent_events_clan_id_not_null1 NOT NULL,
    created_at timestamp with time zone CONSTRAINT cn_clan_recent_events_created_at_not_null1 NOT NULL,
    type text CONSTRAINT cn_clan_recent_events_type_not_null1 NOT NULL,
    account_id bigint CONSTRAINT cn_clan_recent_events_account_id_not_null1 NOT NULL,
    account_name text CONSTRAINT cn_clan_recent_events_account_name_not_null1 NOT NULL,
    old_role text,
    new_role text,
    old_rank integer,
    new_rank integer
);

CREATE TABLE public.cn_clan_recruitment (
    clan_id bigint NOT NULL,
    tag text NOT NULL,
    name text NOT NULL,
    color text NOT NULL,
    emblem text,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    members_count integer NOT NULL,
    active_members integer NOT NULL,
    wn7 real,
    wn8 real,
    wnx real,
    pr real,
    wtr real,
    winrate real,
    battles_30d real,
    stronghold_battles_30d integer DEFAULT 0 NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_clan_refresh_queue (
    clan_id bigint CONSTRAINT cn_clan_refresh_queue_clan_id_not_null1 NOT NULL,
    queued_at timestamp with time zone DEFAULT now() CONSTRAINT cn_clan_refresh_queue_queued_at_not_null1 NOT NULL,
    priority integer DEFAULT 0 CONSTRAINT cn_clan_refresh_queue_priority_not_null1 NOT NULL
);

CREATE TABLE public.cn_clan_snapshots (
    id integer NOT NULL,
    clan_id bigint NOT NULL,
    taken_at timestamp with time zone DEFAULT now() NOT NULL,
    elo_t6 integer,
    skirmish_battles_t6 integer,
    skirmish_wins_t6 integer,
    elo_t8 integer,
    skirmish_battles_t8 integer,
    skirmish_wins_t8 integer,
    elo_t10 integer,
    skirmish_battles_t10 integer,
    skirmish_wins_t10 integer,
    advances_battles_t10 integer,
    advances_wins_t10 integer,
    gm_elo_t10 integer,
    gm_battles_t10 integer,
    gm_wins_t10 integer,
    gm_elo_t8 integer,
    gm_battles_t8 integer,
    gm_wins_t8 integer,
    gm_elo_t6 integer,
    gm_battles_t6 integer,
    gm_wins_t6 integer,
    gm_provinces integer,
    skirmish_battles_t11 integer,
    skirmish_wins_t11 integer
);

CREATE SEQUENCE public.cn_clan_snapshots_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.cn_clan_snapshots_id_seq OWNED BY public.cn_clan_snapshots.id;

CREATE TABLE public.cn_clanless_players (
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    battles integer NOT NULL,
    battles_30d integer,
    winrate real,
    wn7 real,
    wn8 real,
    wnx real,
    pr real,
    wtr real,
    last_battle_at timestamp with time zone,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    last_clan_tag text,
    last_clan_color text,
    last_clan_left_at timestamp with time zone,
    skirmish_battles integer DEFAULT 0 NOT NULL,
    advances_battles integer DEFAULT 0 NOT NULL,
    clan_wars_battles integer DEFAULT 0 NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_clans (
    id bigint CONSTRAINT cn_clans_id_not_null1 NOT NULL,
    tag text CONSTRAINT cn_clans_tag_not_null1 NOT NULL,
    tag_lower text CONSTRAINT cn_clans_tag_lower_not_null1 NOT NULL,
    name text CONSTRAINT cn_clans_name_not_null1 NOT NULL,
    color text CONSTRAINT cn_clans_color_not_null1 NOT NULL,
    emblem text CONSTRAINT cn_clans_emblem_not_null1 NOT NULL,
    motto text CONSTRAINT cn_clans_motto_not_null1 NOT NULL,
    description_html text CONSTRAINT cn_clans_description_html_not_null1 NOT NULL,
    members_count integer CONSTRAINT cn_clans_members_count_not_null1 NOT NULL,
    leader_id bigint CONSTRAINT cn_clans_leader_id_not_null1 NOT NULL,
    leader_name text CONSTRAINT cn_clans_leader_name_not_null1 NOT NULL,
    creator_id bigint CONSTRAINT cn_clans_creator_id_not_null1 NOT NULL,
    creator_name text CONSTRAINT cn_clans_creator_name_not_null1 NOT NULL,
    created_at_wg timestamp with time zone CONSTRAINT cn_clans_created_at_wg_not_null1 NOT NULL,
    is_disbanded boolean DEFAULT false CONSTRAINT cn_clans_is_disbanded_not_null1 NOT NULL,
    languages text[] DEFAULT '{}'::text[] CONSTRAINT cn_clans_languages_not_null1 NOT NULL,
    first_seen_at timestamp with time zone DEFAULT now() CONSTRAINT cn_clans_first_seen_at_not_null1 NOT NULL,
    last_refreshed_at timestamp with time zone,
    vehicles_count integer,
    stronghold_due_at timestamp with time zone DEFAULT '1970-01-01 00:00:00+00'::timestamp with time zone NOT NULL,
    events_refreshed_at timestamp with time zone,
    tournament_wins integer DEFAULT 0 NOT NULL,
    tournament_featured_wins integer DEFAULT 0 NOT NULL,
    tournament_best_title text,
    tournament_best_at timestamp with time zone,
    disbanded_at timestamp with time zone
);

CREATE TABLE public.cn_coverage_stats (
    id smallint DEFAULT 1 NOT NULL,
    payload jsonb NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    refresh_started_at timestamp with time zone
);

CREATE TABLE public.cn_coverage_trends (
    id smallint DEFAULT 1 NOT NULL,
    player_snapshots_last24h bigint NOT NULL,
    player_snapshots_daily jsonb NOT NULL,
    first_snapshots_daily jsonb NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_hof_boards (
    time_slice text NOT NULL,
    battles_floor smallint NOT NULL,
    tank_id integer NOT NULL,
    total smallint NOT NULL,
    as_of timestamp with time zone NOT NULL,
    read_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_hof_vehicle_rows (
    time_slice text NOT NULL,
    battles_floor smallint NOT NULL,
    tank_id integer NOT NULL,
    "position" smallint NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    clan_id bigint,
    clan_tag text,
    clan_color text,
    battles integer NOT NULL,
    wtr integer NOT NULL,
    win_rate real NOT NULL,
    damage_dealt real NOT NULL,
    damage_assisted real NOT NULL,
    damage_blocked real,
    frags real NOT NULL,
    xp real NOT NULL,
    spotted real NOT NULL,
    survival real NOT NULL,
    hit_rate real NOT NULL,
    capture_points real NOT NULL,
    defense_points real NOT NULL,
    damage_ratio real NOT NULL,
    destruction_ratio real NOT NULL,
    as_of timestamp with time zone NOT NULL
);

CREATE TABLE public.cn_maneuvers_clan_history (
    event_name text NOT NULL,
    clan_id bigint NOT NULL,
    captured_at timestamp with time zone NOT NULL,
    place integer NOT NULL,
    fame_points bigint NOT NULL,
    victories integer DEFAULT 0 NOT NULL,
    defeats integer DEFAULT 0 NOT NULL
);

CREATE TABLE public.cn_maneuvers_clans (
    event_name text NOT NULL,
    clan_id bigint NOT NULL,
    place integer NOT NULL,
    fame_points bigint NOT NULL,
    tag text,
    name text,
    victories integer DEFAULT 0 NOT NULL,
    defeats integer DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_maneuvers_editions (
    event_name text NOT NULL,
    start_date timestamp with time zone,
    end_date timestamp with time zone,
    vehicle_levels integer[],
    tank_reward_positions integer,
    clan_gold_positions integer,
    account_bonds_percent integer,
    clan_bonds_percent integer,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_maneuvers_player_history (
    event_name text NOT NULL,
    account_id bigint NOT NULL,
    captured_at timestamp with time zone NOT NULL,
    place integer NOT NULL,
    fame_points bigint NOT NULL,
    victories integer DEFAULT 0 NOT NULL,
    defeats integer DEFAULT 0 NOT NULL
);

CREATE TABLE public.cn_maneuvers_players (
    event_name text NOT NULL,
    account_id bigint NOT NULL,
    place integer NOT NULL,
    fame_points bigint NOT NULL,
    nickname text,
    clan_id bigint,
    clan_tag text,
    victories integer DEFAULT 0 NOT NULL,
    defeats integer DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_maneuvers_snapshots (
    event_name text NOT NULL,
    captured_at timestamp with time zone NOT NULL,
    player_count integer NOT NULL,
    player_unfiltered_count integer,
    clan_count integer NOT NULL,
    clan_unfiltered_count integer,
    tank_cutoff_points bigint,
    clan_gold_cutoff_points bigint,
    top_player_points bigint,
    top_clan_points bigint,
    total_fame_points bigint
);

CREATE TABLE public.cn_mode_economy (
    mode text NOT NULL,
    tier smallint NOT NULL,
    window_days integer NOT NULL,
    battles integer NOT NULL,
    records integer NOT NULL,
    players integer NOT NULL,
    wins integer NOT NULL,
    credits bigint NOT NULL,
    xp bigint NOT NULL,
    seconds bigint NOT NULL,
    net_records integer NOT NULL,
    net_players integer NOT NULL,
    net_gross bigint NOT NULL,
    net_costs bigint NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_onslaught_daily (
    event_id text NOT NULL,
    account_id bigint NOT NULL,
    day date NOT NULL,
    battles integer NOT NULL,
    points integer NOT NULL,
    samples integer NOT NULL,
    last_at timestamp with time zone NOT NULL,
    battles_total integer NOT NULL,
    rating_total integer NOT NULL,
    best_rank integer NOT NULL,
    rank_end integer NOT NULL
);

CREATE TABLE public.cn_onslaught_rating_history (
    event_id text NOT NULL,
    account_id bigint NOT NULL,
    captured_at timestamp with time zone NOT NULL,
    rank integer NOT NULL,
    rating integer NOT NULL,
    battles integer NOT NULL
);

CREATE TABLE public.cn_onslaught_ratings (
    event_id text NOT NULL,
    account_id bigint NOT NULL,
    rank integer NOT NULL,
    rating integer NOT NULL,
    battles integer NOT NULL,
    p1 integer,
    name text NOT NULL,
    clan_tag text,
    clan_color text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    current_name text,
    current_clan_tag text,
    current_clan_color text
);

CREATE TABLE public.cn_onslaught_season_snapshots (
    event_id text NOT NULL,
    captured_at timestamp with time zone NOT NULL,
    ranked_count integer NOT NULL,
    elite_position integer,
    elite_points integer,
    master_position integer,
    master_points integer,
    top_rating integer,
    min_rating integer,
    total_battles bigint,
    last_recalculation_ts bigint
);

CREATE TABLE public.cn_onslaught_seasons (
    event_id text NOT NULL,
    name text NOT NULL,
    start_date timestamp with time zone,
    end_date timestamp with time zone,
    elite_position integer,
    elite_points integer,
    master_position integer,
    last_recalculation_ts bigint,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    codename text,
    season_ordinal text,
    year_id text,
    year_name text
);

CREATE TABLE public.cn_player_achievements (
    player_id integer NOT NULL,
    counts jsonb NOT NULL,
    earned integer NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_player_activity (
    day date NOT NULL,
    metric text NOT NULL,
    band text NOT NULL,
    activity_window text NOT NULL,
    band_from integer,
    band_to integer,
    min_battles integer NOT NULL,
    players integer NOT NULL,
    observed integer NOT NULL,
    active integer NOT NULL,
    measured integer NOT NULL,
    battles bigint NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_player_archived_modes (
    player_id integer NOT NULL,
    mode text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    battles integer NOT NULL,
    wins integer NOT NULL,
    losses integer NOT NULL,
    draws integer NOT NULL,
    survived_battles integer NOT NULL,
    frags integer NOT NULL,
    damage_dealt bigint NOT NULL,
    spotted integer NOT NULL,
    capture_points integer NOT NULL,
    dropped_capture_points integer NOT NULL,
    battle_avg_xp integer NOT NULL
);

CREATE TABLE public.cn_player_clan_history (
    id integer CONSTRAINT cn_player_clan_history_id_not_null1 NOT NULL,
    account_id bigint CONSTRAINT cn_player_clan_history_account_id_not_null1 NOT NULL,
    fetched_at timestamp with time zone DEFAULT now() CONSTRAINT cn_player_clan_history_fetched_at_not_null1 NOT NULL,
    data jsonb CONSTRAINT cn_player_clan_history_data_not_null1 NOT NULL
);

CREATE SEQUENCE public.cn_player_clan_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.cn_player_clan_history_id_seq OWNED BY public.cn_player_clan_history.id;

CREATE TABLE public.cn_player_distribution (
    id smallint DEFAULT 1 NOT NULL,
    min_battles integer NOT NULL,
    players bigint NOT NULL,
    winrate jsonb NOT NULL,
    wnx jsonb NOT NULL,
    by_tier jsonb NOT NULL,
    by_type jsonb NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    wn7 jsonb DEFAULT '[]'::jsonb NOT NULL,
    wn8 jsonb DEFAULT '[]'::jsonb NOT NULL,
    pr jsonb,
    wtr jsonb,
    recent jsonb
);

CREATE TABLE public.cn_player_garage (
    account_id bigint NOT NULL,
    tank_id integer NOT NULL,
    verified_at timestamp with time zone DEFAULT now() NOT NULL,
    source smallint NOT NULL
);

CREATE TABLE public.cn_player_marks (
    account_id bigint NOT NULL,
    marks_1_by_tier integer[] DEFAULT '{}'::integer[] NOT NULL,
    marks_2_by_tier integer[] DEFAULT '{}'::integer[] NOT NULL,
    marks_3_by_tier integer[] DEFAULT '{}'::integer[] NOT NULL,
    marks_1_total integer DEFAULT 0 NOT NULL,
    marks_2_total integer DEFAULT 0 NOT NULL,
    marks_3_total integer DEFAULT 0 NOT NULL,
    known integer DEFAULT 0 NOT NULL,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    measured_at timestamp with time zone DEFAULT now() NOT NULL,
    battles integer DEFAULT 0 NOT NULL
);

CREATE TABLE public.cn_player_name_history (
    id integer NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE SEQUENCE public.cn_player_name_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.cn_player_name_history_id_seq OWNED BY public.cn_player_name_history.id;

CREATE TABLE public.cn_player_period_ratings (
    period text NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    battles integer NOT NULL,
    wins integer,
    wn7 real,
    wn8 real,
    wnx real,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    clan_tag text,
    clan_color text,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    languages_at timestamp with time zone,
    min_tier smallint DEFAULT 6 NOT NULL,
    pr real,
    wtr real
);

CREATE TABLE public.cn_player_ratings (
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    battles integer NOT NULL,
    wn7 real,
    wn8 real,
    wnx real,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    clan_tag text,
    clan_color text,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    winrate real,
    pr real,
    wtr real
);

CREATE TABLE public.cn_player_refresh_queue (
    account_id bigint CONSTRAINT cn_player_refresh_queue_account_id_not_null1 NOT NULL,
    queued_at timestamp with time zone DEFAULT now() CONSTRAINT cn_player_refresh_queue_queued_at_not_null1 NOT NULL,
    priority integer DEFAULT 0 CONSTRAINT cn_player_refresh_queue_priority_not_null1 NOT NULL
);

CREATE TABLE public.cn_player_skirmish_tiers (
    player_id integer NOT NULL,
    tier smallint NOT NULL,
    taken_at timestamp with time zone DEFAULT now() NOT NULL,
    battles integer NOT NULL,
    wins integer NOT NULL,
    losses integer NOT NULL,
    draws integer NOT NULL,
    survived_battles integer NOT NULL,
    frags integer NOT NULL,
    damage_dealt bigint NOT NULL,
    spotted integer NOT NULL,
    capture_points integer NOT NULL,
    dropped_capture_points integer NOT NULL,
    xp bigint NOT NULL
);

CREATE TABLE public.cn_player_snapshots (
    id integer NOT NULL,
    player_id integer NOT NULL,
    taken_at timestamp with time zone DEFAULT now() NOT NULL,
    battles integer NOT NULL,
    wins integer NOT NULL,
    losses integer NOT NULL,
    draws integer NOT NULL,
    survived_battles integer NOT NULL,
    frags integer NOT NULL,
    damage_dealt bigint NOT NULL,
    damage_received bigint NOT NULL,
    xp bigint NOT NULL,
    battle_avg_xp integer NOT NULL,
    spotted integer NOT NULL,
    capture_points integer NOT NULL,
    dropped_capture_points integer NOT NULL,
    hits integer NOT NULL,
    shots integer NOT NULL,
    hits_percents real NOT NULL,
    global_rating integer NOT NULL,
    wtr integer,
    clan_id bigint,
    skirmish_battles integer,
    skirmish_wins integer,
    skirmish_losses integer,
    skirmish_draws integer,
    skirmish_survived_battles integer,
    skirmish_frags integer,
    skirmish_damage_dealt bigint,
    skirmish_spotted integer,
    skirmish_capture_points integer,
    skirmish_dropped_capture_points integer,
    skirmish_battle_avg_xp integer,
    fortified_battles integer,
    fortified_wins integer,
    fortified_losses integer,
    fortified_draws integer,
    fortified_survived_battles integer,
    fortified_frags integer,
    fortified_damage_dealt bigint,
    fortified_spotted integer,
    fortified_capture_points integer,
    fortified_dropped_capture_points integer,
    fortified_battle_avg_xp integer,
    epic_battles integer,
    epic_wins integer,
    epic_losses integer,
    epic_draws integer,
    epic_survived_battles integer,
    epic_frags integer,
    epic_damage_dealt bigint,
    epic_spotted integer,
    epic_capture_points integer,
    epic_dropped_capture_points integer,
    epic_battle_avg_xp integer,
    fallout_battles integer,
    fallout_wins integer,
    fallout_losses integer,
    fallout_draws integer,
    fallout_survived_battles integer,
    fallout_frags integer,
    fallout_damage_dealt bigint,
    fallout_spotted integer,
    fallout_capture_points integer,
    fallout_dropped_capture_points integer,
    fallout_battle_avg_xp integer,
    ranked_battles integer,
    ranked_wins integer,
    ranked_losses integer,
    ranked_draws integer,
    ranked_survived_battles integer,
    ranked_frags integer,
    ranked_damage_dealt bigint,
    ranked_spotted integer,
    ranked_capture_points integer,
    ranked_dropped_capture_points integer,
    ranked_battle_avg_xp integer,
    cw_absolute_battles integer,
    cw_absolute_wins integer,
    cw_absolute_losses integer,
    cw_absolute_draws integer,
    cw_absolute_survived_battles integer,
    cw_absolute_frags integer,
    cw_absolute_damage_dealt bigint,
    cw_absolute_spotted integer,
    cw_absolute_capture_points integer,
    cw_absolute_dropped_capture_points integer,
    cw_absolute_battle_avg_xp integer,
    cw_champion_battles integer,
    cw_champion_wins integer,
    cw_champion_losses integer,
    cw_champion_draws integer,
    cw_champion_survived_battles integer,
    cw_champion_frags integer,
    cw_champion_damage_dealt bigint,
    cw_champion_spotted integer,
    cw_champion_capture_points integer,
    cw_champion_dropped_capture_points integer,
    cw_champion_battle_avg_xp integer,
    cw_middle_battles integer,
    cw_middle_wins integer,
    cw_middle_losses integer,
    cw_middle_draws integer,
    cw_middle_survived_battles integer,
    cw_middle_frags integer,
    cw_middle_damage_dealt bigint,
    cw_middle_spotted integer,
    cw_middle_capture_points integer,
    cw_middle_dropped_capture_points integer,
    cw_middle_battle_avg_xp integer,
    last_battle_at timestamp with time zone,
    skirmish_xp bigint,
    fortified_xp bigint,
    epic_xp bigint,
    fallout_xp bigint,
    ranked_xp bigint,
    cw_absolute_xp bigint,
    cw_champion_xp bigint,
    cw_middle_xp bigint
);

CREATE SEQUENCE public.cn_player_snapshots_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.cn_player_snapshots_id_seq OWNED BY public.cn_player_snapshots.id;

CREATE TABLE public.cn_player_tank_achievements (
    player_id integer NOT NULL,
    counts jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_player_tier_window_ratings (
    account_id bigint NOT NULL,
    period text NOT NULL,
    min_tier smallint NOT NULL,
    battles integer NOT NULL,
    wins integer NOT NULL,
    wn7 real,
    wn8 real,
    wnx real,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_players (
    id integer CONSTRAINT cn_players_id_not_null1 NOT NULL,
    account_id bigint CONSTRAINT cn_players_account_id_not_null1 NOT NULL,
    nickname text CONSTRAINT cn_players_nickname_not_null1 NOT NULL,
    created_at timestamp with time zone,
    last_battle_at timestamp with time zone,
    clan_id bigint,
    first_seen_at timestamp with time zone DEFAULT now() CONSTRAINT cn_players_first_seen_at_not_null1 NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() CONSTRAINT cn_players_last_seen_at_not_null1 NOT NULL,
    wn7 real,
    wn8 real,
    wnx real,
    wnx_30d real,
    battles_30d integer,
    wn7_30d real,
    wn8_30d real,
    battles integer,
    null_count integer DEFAULT 0 NOT NULL,
    soft_deleted_at timestamp with time zone,
    winrate real,
    wn7_24h real,
    wn8_24h real,
    wnx_24h real,
    battles_24h integer,
    wn7_7d real,
    wn8_7d real,
    wnx_7d real,
    battles_7d integer,
    due_at timestamp with time zone DEFAULT '1970-01-01 00:00:00+00'::timestamp with time zone NOT NULL,
    hr real,
    sh_battles integer,
    sh_wins integer,
    sh_survived integer,
    sh_damage bigint,
    sh_frags integer,
    sh_avg_xp real,
    tournament_wins integer DEFAULT 0 NOT NULL,
    tournament_featured_wins integer DEFAULT 0 NOT NULL,
    tournament_best_title text,
    tournament_best_at timestamp with time zone,
    onslaught_best_tier text,
    onslaught_best_rank integer,
    onslaught_seasons integer DEFAULT 0 NOT NULL,
    wins_30d integer,
    wins_24h integer,
    wins_7d integer,
    first_snapshot_at timestamp with time zone,
    pr integer,
    wtr integer
);

CREATE SEQUENCE public.cn_players_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.cn_players_id_seq OWNED BY public.cn_players.id;

CREATE TABLE public.cn_portal_events (
    path text NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone NOT NULL,
    title text NOT NULL,
    titles jsonb NOT NULL,
    category text NOT NULL,
    color text NOT NULL,
    icon text NOT NULL,
    link text NOT NULL,
    thumbnail text,
    banner text,
    edited_at timestamp with time zone,
    first_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    superseded_at timestamp with time zone,
    discord_event_id text,
    discord_message_id text,
    discord_synced_hash text
);

CREATE TABLE public.cn_portal_monthly_events (
    period text NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    title text NOT NULL,
    titles jsonb NOT NULL,
    descriptions jsonb NOT NULL,
    "position" integer NOT NULL,
    category text NOT NULL,
    color text NOT NULL,
    icon text NOT NULL,
    image text,
    link text,
    first_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    removed_at timestamp with time zone,
    discord_event_id text,
    discord_synced_hash text,
    article_answers boolean
);

CREATE TABLE public.cn_server_online (
    server text NOT NULL,
    sampled_at timestamp with time zone NOT NULL,
    players_online integer NOT NULL
);

CREATE TABLE public.cn_stronghold_ratings (
    tier text NOT NULL,
    period text NOT NULL,
    clan_id bigint NOT NULL,
    tag text NOT NULL,
    name text NOT NULL,
    color text NOT NULL,
    emblem text,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    members_count integer NOT NULL,
    elo integer,
    battles integer NOT NULL,
    wins integer NOT NULL,
    personal_rating integer,
    boost_ratio numeric,
    sr numeric,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    rank integer
);

CREATE TABLE public.cn_tank_loadouts (
    account_id bigint NOT NULL,
    tank_id bigint NOT NULL,
    opt_devices text[],
    consumables text[],
    boosters text[],
    crew_skills text[],
    field_mods text[],
    field_mod_level smallint,
    premium_shell_share real,
    shells_loaded integer,
    modules jsonb,
    crew jsonb,
    progression jsonb,
    setups jsonb,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    marks smallint,
    mark_percent real
);

CREATE TABLE public.cn_tank_modes (
    player_id integer NOT NULL,
    tank_id integer NOT NULL,
    mode text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    battles integer NOT NULL,
    wins integer NOT NULL,
    losses integer NOT NULL,
    draws integer NOT NULL,
    survived_battles integer NOT NULL,
    frags integer NOT NULL,
    damage_dealt bigint NOT NULL,
    damage_received bigint NOT NULL,
    spotted integer NOT NULL,
    capture_points integer NOT NULL,
    dropped_capture_points integer NOT NULL,
    xp bigint NOT NULL,
    hits integer NOT NULL,
    shots integer NOT NULL,
    radio_assisted_damage bigint NOT NULL,
    track_assisted_damage bigint NOT NULL,
    stun_number integer NOT NULL,
    stun_assisted_damage bigint NOT NULL,
    piercings integer,
    damage_blocked bigint,
    tanking_factor real,
    max_damage integer,
    max_xp integer,
    max_frags integer
);

CREATE TABLE public.cn_tank_moe (
    tank_id integer NOT NULL,
    mark1 integer NOT NULL,
    mark2 integer NOT NULL,
    mark3 integer NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_tank_mom (
    tank_id integer CONSTRAINT cn_tank_mastery_tank_id_not_null NOT NULL,
    class3 integer CONSTRAINT cn_tank_mastery_class3_not_null NOT NULL,
    class2 integer CONSTRAINT cn_tank_mastery_class2_not_null NOT NULL,
    class1 integer CONSTRAINT cn_tank_mastery_class1_not_null NOT NULL,
    ace integer CONSTRAINT cn_tank_mastery_ace_not_null NOT NULL,
    updated_at timestamp with time zone DEFAULT now() CONSTRAINT cn_tank_mastery_updated_at_not_null NOT NULL
);

CREATE TABLE public.cn_tank_snapshots (
    player_id integer NOT NULL,
    tank_id integer NOT NULL,
    taken_at timestamp with time zone DEFAULT now() NOT NULL,
    battles integer NOT NULL,
    wins integer NOT NULL,
    damage_dealt bigint NOT NULL,
    spotted integer NOT NULL,
    frags integer NOT NULL,
    dropped_capture_points integer NOT NULL,
    radio_assisted_damage bigint NOT NULL,
    track_assisted_damage bigint NOT NULL,
    xp bigint,
    mark_of_mastery integer,
    survived_battles integer,
    hits integer,
    shots integer,
    piercings integer,
    damage_blocked bigint,
    marks_on_gun integer,
    damage_received bigint,
    capture_points integer,
    stun_number integer,
    stun_assisted_damage bigint,
    tanking_factor real,
    max_xp integer,
    max_frags integer,
    mark_percent real,
    draws integer
);

CREATE TABLE public.cn_tank_stats (
    tank_id bigint NOT NULL,
    players integer NOT NULL,
    avg_battles real NOT NULL,
    avg_damage real NOT NULL,
    winrate real NOT NULL,
    wn7 numeric,
    wn8 numeric,
    wnx numeric,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    player_wr real,
    avg_spots real,
    avg_assist real,
    kdr real,
    hit_pct real,
    pen_pct real,
    avg_blocked real,
    survival real,
    total_battles bigint,
    moe_1 integer,
    moe_2 integer,
    moe_3 integer,
    mom_class3 integer,
    mom_class2 integer,
    mom_class1 integer,
    mom_ace integer
);

CREATE TABLE public.cn_tier_winrate (
    metric text NOT NULL,
    band text NOT NULL,
    band_from integer,
    band_to integer,
    tier smallint NOT NULL,
    min_battles integer NOT NULL,
    players integer NOT NULL,
    battles bigint NOT NULL,
    wins bigint NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_top_clans (
    rank integer CONSTRAINT cn_top_clans_rank_not_null1 NOT NULL,
    clan_id bigint CONSTRAINT cn_top_clans_clan_id_not_null1 NOT NULL,
    tag text CONSTRAINT cn_top_clans_tag_not_null1 NOT NULL,
    name text CONSTRAINT cn_top_clans_name_not_null1 NOT NULL,
    color text CONSTRAINT cn_top_clans_color_not_null1 NOT NULL,
    emblem text,
    members_count integer CONSTRAINT cn_top_clans_members_count_not_null1 NOT NULL,
    rated_members_count integer CONSTRAINT cn_top_clans_rated_members_count_not_null1 NOT NULL,
    avg_wnx numeric CONSTRAINT cn_top_clans_avg_wnx_not_null1 NOT NULL,
    computed_at timestamp with time zone DEFAULT now() CONSTRAINT cn_top_clans_computed_at_not_null1 NOT NULL,
    metric text NOT NULL,
    period text NOT NULL
);

CREATE TABLE public.cn_top_players (
    period text CONSTRAINT cn_top_players_period_not_null1 NOT NULL,
    rank integer CONSTRAINT cn_top_players_rank_not_null1 NOT NULL,
    account_id bigint CONSTRAINT cn_top_players_account_id_not_null1 NOT NULL,
    nickname text CONSTRAINT cn_top_players_nickname_not_null1 NOT NULL,
    clan_tag text,
    clan_color text,
    battles integer CONSTRAINT cn_top_players_battles_not_null1 NOT NULL,
    wnx numeric CONSTRAINT cn_top_players_wnx_not_null1 NOT NULL,
    computed_at timestamp with time zone DEFAULT now() CONSTRAINT cn_top_players_computed_at_not_null1 NOT NULL,
    metric text NOT NULL
);

CREATE TABLE public.cn_top_players_by_tank (
    tank_id bigint NOT NULL,
    metric text NOT NULL,
    rank integer NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    clan_tag text,
    clan_color text,
    battles integer NOT NULL,
    avg_damage real NOT NULL,
    winrate real NOT NULL,
    value numeric NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_tournament_clan_ratings (
    format text NOT NULL,
    rank integer NOT NULL,
    clan_id bigint NOT NULL,
    rating integer NOT NULL,
    players integer NOT NULL,
    lineup jsonb NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_tournament_groups (
    id bigint NOT NULL,
    tournament_id bigint NOT NULL,
    stage_id bigint NOT NULL,
    "order" integer DEFAULT 1 NOT NULL,
    state text NOT NULL,
    teams_count integer DEFAULT 0 NOT NULL,
    winner_rounds integer DEFAULT 0 NOT NULL,
    looser_rounds integer DEFAULT 0 NOT NULL
);

CREATE TABLE public.cn_tournament_matches (
    uuid text NOT NULL,
    tournament_id bigint NOT NULL,
    stage_id bigint NOT NULL,
    group_id bigint NOT NULL,
    state text NOT NULL,
    round integer NOT NULL,
    "position" integer NOT NULL,
    team_1_id bigint,
    team_2_id bigint,
    winner_team_id bigint,
    wins_team_1 integer,
    wins_team_2 integer,
    draws integer,
    maps text,
    start_at timestamp with time zone,
    next_match_for_winner text,
    next_match_for_looser text
);

CREATE TABLE public.cn_tournament_player_ratings (
    format text NOT NULL,
    rank integer NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    clan_id bigint,
    rating integer NOT NULL,
    peak integer NOT NULL,
    matches integer NOT NULL,
    wins integer NOT NULL,
    last_match_at timestamp with time zone NOT NULL,
    last_tournament_id bigint NOT NULL,
    last_team_title text NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.cn_tournament_stages (
    id bigint NOT NULL,
    tournament_id bigint NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    bracket_type text NOT NULL,
    draw_management text NOT NULL,
    winners_per_group integer DEFAULT 1 NOT NULL,
    groups_count integer DEFAULT 0 NOT NULL,
    start_at timestamp with time zone,
    end_at timestamp with time zone
);

CREATE TABLE public.cn_tournament_standings (
    tournament_id bigint NOT NULL,
    stage_id bigint NOT NULL,
    group_id bigint NOT NULL,
    team_id bigint NOT NULL,
    "position" integer,
    seed integer,
    wins integer DEFAULT 0 NOT NULL,
    losses integer DEFAULT 0 NOT NULL,
    draws integer DEFAULT 0 NOT NULL,
    battles_played integer DEFAULT 0 NOT NULL,
    tie_break_wins integer DEFAULT 0 NOT NULL,
    tie_break_losses integer DEFAULT 0 NOT NULL,
    points integer
);

CREATE TABLE public.cn_tournament_team_players (
    tournament_id bigint NOT NULL,
    team_id bigint NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    role text DEFAULT ''::text NOT NULL
);

CREATE TABLE public.cn_tournament_teams (
    id bigint NOT NULL,
    tournament_id bigint NOT NULL,
    title text NOT NULL,
    status text NOT NULL,
    owner_account_id bigint,
    players_count integer DEFAULT 0 NOT NULL,
    max_players integer DEFAULT 0 NOT NULL,
    description text,
    is_password_protected boolean DEFAULT false NOT NULL,
    disqualify_reason text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    clan_id bigint,
    clan_members integer,
    clan_resolved_at timestamp with time zone,
    final_place integer
);

CREATE TABLE public.cn_tournaments (
    id bigint NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    language text DEFAULT 'en'::text NOT NULL,
    status text NOT NULL,
    game_modes text[] DEFAULT '{}'::text[] NOT NULL,
    tier_from integer,
    tier_to integer,
    min_players_in_team integer NOT NULL,
    max_players_in_team integer NOT NULL,
    teams_limit integer,
    confirmed_teams integer DEFAULT 0 NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone NOT NULL,
    registration_from timestamp with time zone,
    registration_till timestamp with time zone,
    prize text,
    prize_tiers jsonb,
    rules jsonb,
    tags jsonb,
    logo_url text,
    is_featured boolean DEFAULT false NOT NULL,
    map_pool text[],
    bracket_types text[],
    total_level_from integer,
    total_level_to integer,
    schedule jsonb,
    detail_synced_at timestamp with time zone,
    synced_at timestamp with time zone DEFAULT now() NOT NULL,
    placements_at timestamp with time zone
);

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2026_09 FOR VALUES FROM ('2026-09-01 00:00:00+00') TO ('2026-10-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2026_10 FOR VALUES FROM ('2026-10-01 00:00:00+00') TO ('2026-11-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2026_11 FOR VALUES FROM ('2026-11-01 00:00:00+00') TO ('2026-12-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2026_12 FOR VALUES FROM ('2026-12-01 00:00:00+00') TO ('2027-01-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_01 FOR VALUES FROM ('2027-01-01 00:00:00+00') TO ('2027-02-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_02 FOR VALUES FROM ('2027-02-01 00:00:00+00') TO ('2027-03-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_03 FOR VALUES FROM ('2027-03-01 00:00:00+00') TO ('2027-04-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_04 FOR VALUES FROM ('2027-04-01 00:00:00+00') TO ('2027-05-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_05 FOR VALUES FROM ('2027-05-01 00:00:00+00') TO ('2027-06-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_06 FOR VALUES FROM ('2027-06-01 00:00:00+00') TO ('2027-07-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_07 FOR VALUES FROM ('2027-07-01 00:00:00+00') TO ('2027-08-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_08 FOR VALUES FROM ('2027-08-01 00:00:00+00') TO ('2027-09-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_09 FOR VALUES FROM ('2027-09-01 00:00:00+00') TO ('2027-10-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_10 FOR VALUES FROM ('2027-10-01 00:00:00+00') TO ('2027-11-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_11 FOR VALUES FROM ('2027-11-01 00:00:00+00') TO ('2027-12-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2027_12 FOR VALUES FROM ('2027-12-01 00:00:00+00') TO ('2028-01-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2028_01 FOR VALUES FROM ('2028-01-01 00:00:00+00') TO ('2028-02-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2028_02 FOR VALUES FROM ('2028-02-01 00:00:00+00') TO ('2028-03-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2028_03 FOR VALUES FROM ('2028-03-01 00:00:00+00') TO ('2028-04-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2028_04 FOR VALUES FROM ('2028-04-01 00:00:00+00') TO ('2028-05-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2028_05 FOR VALUES FROM ('2028-05-01 00:00:00+00') TO ('2028-06-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2028_06 FOR VALUES FROM ('2028-06-01 00:00:00+00') TO ('2028-07-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2028_07 FOR VALUES FROM ('2028-07-01 00:00:00+00') TO ('2028-08-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2028_08 FOR VALUES FROM ('2028-08-01 00:00:00+00') TO ('2028-09-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_2028_09 FOR VALUES FROM ('2028-09-01 00:00:00+00') TO ('2028-10-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battle_loadouts ATTACH PARTITION public.cn_battle_loadouts_default DEFAULT;

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2026_09 FOR VALUES FROM ('2026-09-01 00:00:00+00') TO ('2026-10-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2026_10 FOR VALUES FROM ('2026-10-01 00:00:00+00') TO ('2026-11-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2026_11 FOR VALUES FROM ('2026-11-01 00:00:00+00') TO ('2026-12-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2026_12 FOR VALUES FROM ('2026-12-01 00:00:00+00') TO ('2027-01-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_01 FOR VALUES FROM ('2027-01-01 00:00:00+00') TO ('2027-02-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_02 FOR VALUES FROM ('2027-02-01 00:00:00+00') TO ('2027-03-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_03 FOR VALUES FROM ('2027-03-01 00:00:00+00') TO ('2027-04-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_04 FOR VALUES FROM ('2027-04-01 00:00:00+00') TO ('2027-05-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_05 FOR VALUES FROM ('2027-05-01 00:00:00+00') TO ('2027-06-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_06 FOR VALUES FROM ('2027-06-01 00:00:00+00') TO ('2027-07-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_07 FOR VALUES FROM ('2027-07-01 00:00:00+00') TO ('2027-08-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_08 FOR VALUES FROM ('2027-08-01 00:00:00+00') TO ('2027-09-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_09 FOR VALUES FROM ('2027-09-01 00:00:00+00') TO ('2027-10-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_10 FOR VALUES FROM ('2027-10-01 00:00:00+00') TO ('2027-11-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_11 FOR VALUES FROM ('2027-11-01 00:00:00+00') TO ('2027-12-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2027_12 FOR VALUES FROM ('2027-12-01 00:00:00+00') TO ('2028-01-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2028_01 FOR VALUES FROM ('2028-01-01 00:00:00+00') TO ('2028-02-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2028_02 FOR VALUES FROM ('2028-02-01 00:00:00+00') TO ('2028-03-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2028_03 FOR VALUES FROM ('2028-03-01 00:00:00+00') TO ('2028-04-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2028_04 FOR VALUES FROM ('2028-04-01 00:00:00+00') TO ('2028-05-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2028_05 FOR VALUES FROM ('2028-05-01 00:00:00+00') TO ('2028-06-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2028_06 FOR VALUES FROM ('2028-06-01 00:00:00+00') TO ('2028-07-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2028_07 FOR VALUES FROM ('2028-07-01 00:00:00+00') TO ('2028-08-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2028_08 FOR VALUES FROM ('2028-08-01 00:00:00+00') TO ('2028-09-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_2028_09 FOR VALUES FROM ('2028-09-01 00:00:00+00') TO ('2028-10-01 00:00:00+00');

ALTER TABLE ONLY public.cn_battles ATTACH PARTITION public.cn_battles_default DEFAULT;

ALTER TABLE ONLY public.cn_clan_name_history ALTER COLUMN id SET DEFAULT nextval('public.cn_clan_name_history_id_seq'::regclass);

ALTER TABLE ONLY public.cn_clan_snapshots ALTER COLUMN id SET DEFAULT nextval('public.cn_clan_snapshots_id_seq'::regclass);

ALTER TABLE ONLY public.cn_player_clan_history ALTER COLUMN id SET DEFAULT nextval('public.cn_player_clan_history_id_seq'::regclass);

ALTER TABLE ONLY public.cn_player_name_history ALTER COLUMN id SET DEFAULT nextval('public.cn_player_name_history_id_seq'::regclass);

ALTER TABLE ONLY public.cn_player_snapshots ALTER COLUMN id SET DEFAULT nextval('public.cn_player_snapshots_id_seq'::regclass);

ALTER TABLE ONLY public.cn_players ALTER COLUMN id SET DEFAULT nextval('public.cn_players_id_seq'::regclass);

ALTER TABLE ONLY public.cn_battle_hits
    ADD CONSTRAINT cn_battle_hits_pkey PRIMARY KEY (arena_unique_id, victim_id, attacker_id, at);

ALTER TABLE ONLY public.cn_battle_loadouts
    ADD CONSTRAINT cn_battle_loadouts_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2026_09
    ADD CONSTRAINT cn_battle_loadouts_2026_09_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2026_10
    ADD CONSTRAINT cn_battle_loadouts_2026_10_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2026_11
    ADD CONSTRAINT cn_battle_loadouts_2026_11_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2026_12
    ADD CONSTRAINT cn_battle_loadouts_2026_12_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_01
    ADD CONSTRAINT cn_battle_loadouts_2027_01_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_02
    ADD CONSTRAINT cn_battle_loadouts_2027_02_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_03
    ADD CONSTRAINT cn_battle_loadouts_2027_03_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_04
    ADD CONSTRAINT cn_battle_loadouts_2027_04_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_05
    ADD CONSTRAINT cn_battle_loadouts_2027_05_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_06
    ADD CONSTRAINT cn_battle_loadouts_2027_06_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_07
    ADD CONSTRAINT cn_battle_loadouts_2027_07_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_08
    ADD CONSTRAINT cn_battle_loadouts_2027_08_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_09
    ADD CONSTRAINT cn_battle_loadouts_2027_09_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_10
    ADD CONSTRAINT cn_battle_loadouts_2027_10_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_11
    ADD CONSTRAINT cn_battle_loadouts_2027_11_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2027_12
    ADD CONSTRAINT cn_battle_loadouts_2027_12_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2028_01
    ADD CONSTRAINT cn_battle_loadouts_2028_01_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2028_02
    ADD CONSTRAINT cn_battle_loadouts_2028_02_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2028_03
    ADD CONSTRAINT cn_battle_loadouts_2028_03_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2028_04
    ADD CONSTRAINT cn_battle_loadouts_2028_04_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2028_05
    ADD CONSTRAINT cn_battle_loadouts_2028_05_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2028_06
    ADD CONSTRAINT cn_battle_loadouts_2028_06_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2028_07
    ADD CONSTRAINT cn_battle_loadouts_2028_07_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2028_08
    ADD CONSTRAINT cn_battle_loadouts_2028_08_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_2028_09
    ADD CONSTRAINT cn_battle_loadouts_2028_09_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_loadouts_default
    ADD CONSTRAINT cn_battle_loadouts_default_pkey PRIMARY KEY (started_at, arena_unique_id, vehicle_id, life);

ALTER TABLE ONLY public.cn_battle_spots
    ADD CONSTRAINT cn_battle_spots_pkey PRIMARY KEY (arena_unique_id, vehicle_id);

ALTER TABLE ONLY public.cn_battles
    ADD CONSTRAINT cn_battles_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2026_09
    ADD CONSTRAINT cn_battles_2026_09_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2026_10
    ADD CONSTRAINT cn_battles_2026_10_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2026_11
    ADD CONSTRAINT cn_battles_2026_11_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2026_12
    ADD CONSTRAINT cn_battles_2026_12_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_01
    ADD CONSTRAINT cn_battles_2027_01_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_02
    ADD CONSTRAINT cn_battles_2027_02_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_03
    ADD CONSTRAINT cn_battles_2027_03_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_04
    ADD CONSTRAINT cn_battles_2027_04_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_05
    ADD CONSTRAINT cn_battles_2027_05_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_06
    ADD CONSTRAINT cn_battles_2027_06_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_07
    ADD CONSTRAINT cn_battles_2027_07_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_08
    ADD CONSTRAINT cn_battles_2027_08_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_09
    ADD CONSTRAINT cn_battles_2027_09_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_10
    ADD CONSTRAINT cn_battles_2027_10_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_11
    ADD CONSTRAINT cn_battles_2027_11_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2027_12
    ADD CONSTRAINT cn_battles_2027_12_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2028_01
    ADD CONSTRAINT cn_battles_2028_01_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2028_02
    ADD CONSTRAINT cn_battles_2028_02_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2028_03
    ADD CONSTRAINT cn_battles_2028_03_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2028_04
    ADD CONSTRAINT cn_battles_2028_04_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2028_05
    ADD CONSTRAINT cn_battles_2028_05_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2028_06
    ADD CONSTRAINT cn_battles_2028_06_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2028_07
    ADD CONSTRAINT cn_battles_2028_07_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2028_08
    ADD CONSTRAINT cn_battles_2028_08_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_2028_09
    ADD CONSTRAINT cn_battles_2028_09_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_battles_default
    ADD CONSTRAINT cn_battles_default_pkey PRIMARY KEY (started_at, arena_unique_id);

ALTER TABLE ONLY public.cn_clan_boost_discord
    ADD CONSTRAINT cn_clan_boost_discord_pkey PRIMARY KEY (clan_id);

ALTER TABLE ONLY public.cn_clan_boost_log
    ADD CONSTRAINT cn_clan_boost_log_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_clan_boost_workflow
    ADD CONSTRAINT cn_clan_boost_workflow_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_clan_members
    ADD CONSTRAINT cn_clan_members_pkey PRIMARY KEY (clan_id, account_id);

ALTER TABLE ONLY public.cn_clan_name_history
    ADD CONSTRAINT cn_clan_name_history_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_clan_ratings
    ADD CONSTRAINT cn_clan_ratings_pkey PRIMARY KEY (metric, clan_id);

ALTER TABLE ONLY public.cn_clan_recent_events
    ADD CONSTRAINT cn_clan_recent_events_pkey PRIMARY KEY (clan_id, created_at, type, account_id);

ALTER TABLE ONLY public.cn_clan_recruitment
    ADD CONSTRAINT cn_clan_recruitment_pkey PRIMARY KEY (clan_id);

ALTER TABLE ONLY public.cn_clan_refresh_queue
    ADD CONSTRAINT cn_clan_refresh_queue_pkey PRIMARY KEY (clan_id);

ALTER TABLE ONLY public.cn_clan_snapshots
    ADD CONSTRAINT cn_clan_snapshots_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_clanless_players
    ADD CONSTRAINT cn_clanless_players_pkey PRIMARY KEY (account_id);

ALTER TABLE ONLY public.cn_clans
    ADD CONSTRAINT cn_clans_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_coverage_stats
    ADD CONSTRAINT cn_coverage_stats_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_coverage_trends
    ADD CONSTRAINT cn_coverage_trends_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_hof_boards
    ADD CONSTRAINT cn_hof_boards_pkey PRIMARY KEY (time_slice, battles_floor, tank_id);

ALTER TABLE ONLY public.cn_hof_vehicle_rows
    ADD CONSTRAINT cn_hof_vehicle_rows_pkey PRIMARY KEY (time_slice, battles_floor, tank_id, "position");

ALTER TABLE ONLY public.cn_maneuvers_clan_history
    ADD CONSTRAINT cn_maneuvers_clan_history_pk PRIMARY KEY (event_name, clan_id, captured_at);

ALTER TABLE ONLY public.cn_maneuvers_clans
    ADD CONSTRAINT cn_maneuvers_clans_pk PRIMARY KEY (event_name, clan_id);

ALTER TABLE ONLY public.cn_maneuvers_editions
    ADD CONSTRAINT cn_maneuvers_editions_pkey PRIMARY KEY (event_name);

ALTER TABLE ONLY public.cn_maneuvers_player_history
    ADD CONSTRAINT cn_maneuvers_player_history_pk PRIMARY KEY (event_name, account_id, captured_at);

ALTER TABLE ONLY public.cn_maneuvers_players
    ADD CONSTRAINT cn_maneuvers_players_pk PRIMARY KEY (event_name, account_id);

ALTER TABLE ONLY public.cn_maneuvers_snapshots
    ADD CONSTRAINT cn_maneuvers_snapshots_pk PRIMARY KEY (event_name, captured_at);

ALTER TABLE ONLY public.cn_mode_economy
    ADD CONSTRAINT cn_mode_economy_pkey PRIMARY KEY (mode, tier);

ALTER TABLE ONLY public.cn_onslaught_daily
    ADD CONSTRAINT cn_onslaught_daily_pkey PRIMARY KEY (event_id, account_id, day);

ALTER TABLE ONLY public.cn_onslaught_rating_history
    ADD CONSTRAINT cn_onslaught_rating_history_pkey PRIMARY KEY (event_id, account_id, captured_at);

ALTER TABLE ONLY public.cn_onslaught_ratings
    ADD CONSTRAINT cn_onslaught_ratings_pk PRIMARY KEY (event_id, account_id);

ALTER TABLE ONLY public.cn_onslaught_season_snapshots
    ADD CONSTRAINT cn_onslaught_season_snapshots_pkey PRIMARY KEY (event_id, captured_at);

ALTER TABLE ONLY public.cn_onslaught_seasons
    ADD CONSTRAINT cn_onslaught_seasons_pkey PRIMARY KEY (event_id);

ALTER TABLE ONLY public.cn_player_achievements
    ADD CONSTRAINT cn_player_achievements_pkey PRIMARY KEY (player_id);

ALTER TABLE ONLY public.cn_player_activity
    ADD CONSTRAINT cn_player_activity_pkey PRIMARY KEY (metric, activity_window, band, day);

ALTER TABLE ONLY public.cn_player_archived_modes
    ADD CONSTRAINT cn_player_archived_modes_pkey PRIMARY KEY (player_id, mode);

ALTER TABLE ONLY public.cn_player_clan_history
    ADD CONSTRAINT cn_player_clan_history_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_player_distribution
    ADD CONSTRAINT cn_player_distribution_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_player_garage
    ADD CONSTRAINT cn_player_garage_pkey PRIMARY KEY (account_id, tank_id, source);

ALTER TABLE ONLY public.cn_player_marks
    ADD CONSTRAINT cn_player_marks_pkey PRIMARY KEY (account_id);

ALTER TABLE ONLY public.cn_player_name_history
    ADD CONSTRAINT cn_player_name_history_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_player_period_ratings
    ADD CONSTRAINT cn_player_period_ratings_period_min_tier_account_id_pk PRIMARY KEY (period, min_tier, account_id);

ALTER TABLE ONLY public.cn_player_ratings
    ADD CONSTRAINT cn_player_ratings_pkey PRIMARY KEY (account_id);

ALTER TABLE ONLY public.cn_player_refresh_queue
    ADD CONSTRAINT cn_player_refresh_queue_pkey PRIMARY KEY (account_id);

ALTER TABLE ONLY public.cn_player_skirmish_tiers
    ADD CONSTRAINT cn_player_skirmish_tiers_pkey PRIMARY KEY (player_id, tier, taken_at);

ALTER TABLE ONLY public.cn_player_snapshots
    ADD CONSTRAINT cn_player_snapshots_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_player_tank_achievements
    ADD CONSTRAINT cn_player_tank_achievements_pkey PRIMARY KEY (player_id);

ALTER TABLE ONLY public.cn_player_tier_window_ratings
    ADD CONSTRAINT cn_player_tier_window_ratings_account_id_period_min_tier_pk PRIMARY KEY (account_id, period, min_tier);

ALTER TABLE ONLY public.cn_players
    ADD CONSTRAINT cn_players_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_portal_events
    ADD CONSTRAINT cn_portal_events_pkey PRIMARY KEY (path, start_at);

ALTER TABLE ONLY public.cn_portal_monthly_events
    ADD CONSTRAINT cn_portal_monthly_events_pkey PRIMARY KEY (period, start_date, title);

ALTER TABLE ONLY public.cn_server_online
    ADD CONSTRAINT cn_server_online_pkey PRIMARY KEY (server, sampled_at);

ALTER TABLE ONLY public.cn_stronghold_ratings
    ADD CONSTRAINT cn_stronghold_ratings_pkey PRIMARY KEY (tier, period, clan_id);

ALTER TABLE ONLY public.cn_tank_loadouts
    ADD CONSTRAINT cn_tank_loadouts_account_id_tank_id_pk PRIMARY KEY (account_id, tank_id);

ALTER TABLE ONLY public.cn_tank_mom
    ADD CONSTRAINT cn_tank_mastery_pkey PRIMARY KEY (tank_id);

ALTER TABLE ONLY public.cn_tank_modes
    ADD CONSTRAINT cn_tank_modes_pkey PRIMARY KEY (player_id, tank_id, mode);

ALTER TABLE ONLY public.cn_tank_moe
    ADD CONSTRAINT cn_tank_moe_pkey PRIMARY KEY (tank_id);

ALTER TABLE ONLY public.cn_tank_snapshots
    ADD CONSTRAINT cn_tank_snapshots_pkey PRIMARY KEY (player_id, tank_id, battles);

ALTER TABLE ONLY public.cn_tank_stats
    ADD CONSTRAINT cn_tank_stats_pkey PRIMARY KEY (tank_id);

ALTER TABLE ONLY public.cn_tier_winrate
    ADD CONSTRAINT cn_tier_winrate_pkey PRIMARY KEY (metric, band, tier);

ALTER TABLE ONLY public.cn_top_clans
    ADD CONSTRAINT cn_top_clans_pkey PRIMARY KEY (metric, period, rank);

ALTER TABLE ONLY public.cn_top_players_by_tank
    ADD CONSTRAINT cn_top_players_by_tank_pkey PRIMARY KEY (tank_id, metric, rank);

ALTER TABLE ONLY public.cn_top_players
    ADD CONSTRAINT cn_top_players_pkey PRIMARY KEY (metric, period, rank);

ALTER TABLE ONLY public.cn_tournament_clan_ratings
    ADD CONSTRAINT cn_tournament_clan_ratings_format_clan_id_pk PRIMARY KEY (format, clan_id);

ALTER TABLE ONLY public.cn_tournament_groups
    ADD CONSTRAINT cn_tournament_groups_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_tournament_matches
    ADD CONSTRAINT cn_tournament_matches_tournament_id_uuid_pk PRIMARY KEY (tournament_id, uuid);

ALTER TABLE ONLY public.cn_tournament_player_ratings
    ADD CONSTRAINT cn_tournament_player_ratings_format_account_id_pk PRIMARY KEY (format, account_id);

ALTER TABLE ONLY public.cn_tournament_stages
    ADD CONSTRAINT cn_tournament_stages_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_tournament_standings
    ADD CONSTRAINT cn_tournament_standings_group_id_team_id_pk PRIMARY KEY (group_id, team_id);

ALTER TABLE ONLY public.cn_tournament_team_players
    ADD CONSTRAINT cn_tournament_team_players_team_id_account_id_pk PRIMARY KEY (team_id, account_id);

ALTER TABLE ONLY public.cn_tournament_teams
    ADD CONSTRAINT cn_tournament_teams_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.cn_tournaments
    ADD CONSTRAINT cn_tournaments_pkey PRIMARY KEY (id);

CREATE INDEX cn_battle_hits_map_idx ON public.cn_battle_hits USING btree (map_name, battle_type, started_at);

CREATE INDEX cn_battle_loadouts_account_idx ON ONLY public.cn_battle_loadouts USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2026_09_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2026_09 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_skills_idx ON ONLY public.cn_battle_loadouts USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2026_09_crew_role_skills_idx ON public.cn_battle_loadouts_2026_09 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_devices_idx ON ONLY public.cn_battle_loadouts USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2026_09_opt_devices_idx ON public.cn_battle_loadouts_2026_09 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_tank_idx ON ONLY public.cn_battle_loadouts USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2026_09_tank_id_started_at_idx ON public.cn_battle_loadouts_2026_09 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2026_10_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2026_10 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2026_10_crew_role_skills_idx ON public.cn_battle_loadouts_2026_10 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2026_10_opt_devices_idx ON public.cn_battle_loadouts_2026_10 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2026_10_tank_id_started_at_idx ON public.cn_battle_loadouts_2026_10 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2026_11_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2026_11 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2026_11_crew_role_skills_idx ON public.cn_battle_loadouts_2026_11 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2026_11_opt_devices_idx ON public.cn_battle_loadouts_2026_11 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2026_11_tank_id_started_at_idx ON public.cn_battle_loadouts_2026_11 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2026_12_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2026_12 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2026_12_crew_role_skills_idx ON public.cn_battle_loadouts_2026_12 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2026_12_opt_devices_idx ON public.cn_battle_loadouts_2026_12 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2026_12_tank_id_started_at_idx ON public.cn_battle_loadouts_2026_12 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_01_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_01 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_01_crew_role_skills_idx ON public.cn_battle_loadouts_2027_01 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_01_opt_devices_idx ON public.cn_battle_loadouts_2027_01 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_01_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_01 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_02_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_02 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_02_crew_role_skills_idx ON public.cn_battle_loadouts_2027_02 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_02_opt_devices_idx ON public.cn_battle_loadouts_2027_02 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_02_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_02 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_03_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_03 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_03_crew_role_skills_idx ON public.cn_battle_loadouts_2027_03 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_03_opt_devices_idx ON public.cn_battle_loadouts_2027_03 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_03_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_03 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_04_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_04 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_04_crew_role_skills_idx ON public.cn_battle_loadouts_2027_04 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_04_opt_devices_idx ON public.cn_battle_loadouts_2027_04 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_04_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_04 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_05_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_05 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_05_crew_role_skills_idx ON public.cn_battle_loadouts_2027_05 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_05_opt_devices_idx ON public.cn_battle_loadouts_2027_05 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_05_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_05 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_06_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_06 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_06_crew_role_skills_idx ON public.cn_battle_loadouts_2027_06 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_06_opt_devices_idx ON public.cn_battle_loadouts_2027_06 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_06_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_06 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_07_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_07 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_07_crew_role_skills_idx ON public.cn_battle_loadouts_2027_07 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_07_opt_devices_idx ON public.cn_battle_loadouts_2027_07 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_07_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_07 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_08_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_08 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_08_crew_role_skills_idx ON public.cn_battle_loadouts_2027_08 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_08_opt_devices_idx ON public.cn_battle_loadouts_2027_08 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_08_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_08 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_09_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_09 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_09_crew_role_skills_idx ON public.cn_battle_loadouts_2027_09 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_09_opt_devices_idx ON public.cn_battle_loadouts_2027_09 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_09_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_09 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_10_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_10 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_10_crew_role_skills_idx ON public.cn_battle_loadouts_2027_10 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_10_opt_devices_idx ON public.cn_battle_loadouts_2027_10 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_10_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_10 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_11_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_11 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_11_crew_role_skills_idx ON public.cn_battle_loadouts_2027_11 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_11_opt_devices_idx ON public.cn_battle_loadouts_2027_11 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_11_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_11 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_12_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_12 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2027_12_crew_role_skills_idx ON public.cn_battle_loadouts_2027_12 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2027_12_opt_devices_idx ON public.cn_battle_loadouts_2027_12 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2027_12_tank_id_started_at_idx ON public.cn_battle_loadouts_2027_12 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_01_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_01 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_01_crew_role_skills_idx ON public.cn_battle_loadouts_2028_01 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2028_01_opt_devices_idx ON public.cn_battle_loadouts_2028_01 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2028_01_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_01 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_02_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_02 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_02_crew_role_skills_idx ON public.cn_battle_loadouts_2028_02 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2028_02_opt_devices_idx ON public.cn_battle_loadouts_2028_02 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2028_02_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_02 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_03_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_03 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_03_crew_role_skills_idx ON public.cn_battle_loadouts_2028_03 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2028_03_opt_devices_idx ON public.cn_battle_loadouts_2028_03 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2028_03_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_03 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_04_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_04 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_04_crew_role_skills_idx ON public.cn_battle_loadouts_2028_04 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2028_04_opt_devices_idx ON public.cn_battle_loadouts_2028_04 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2028_04_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_04 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_05_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_05 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_05_crew_role_skills_idx ON public.cn_battle_loadouts_2028_05 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2028_05_opt_devices_idx ON public.cn_battle_loadouts_2028_05 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2028_05_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_05 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_06_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_06 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_06_crew_role_skills_idx ON public.cn_battle_loadouts_2028_06 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2028_06_opt_devices_idx ON public.cn_battle_loadouts_2028_06 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2028_06_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_06 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_07_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_07 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_07_crew_role_skills_idx ON public.cn_battle_loadouts_2028_07 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2028_07_opt_devices_idx ON public.cn_battle_loadouts_2028_07 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2028_07_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_07 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_08_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_08 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_08_crew_role_skills_idx ON public.cn_battle_loadouts_2028_08 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2028_08_opt_devices_idx ON public.cn_battle_loadouts_2028_08 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2028_08_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_08 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_09_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_09 USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_2028_09_crew_role_skills_idx ON public.cn_battle_loadouts_2028_09 USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_2028_09_opt_devices_idx ON public.cn_battle_loadouts_2028_09 USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_2028_09_tank_id_started_at_idx ON public.cn_battle_loadouts_2028_09 USING btree (tank_id, started_at);

CREATE INDEX cn_battle_loadouts_default_account_id_tank_id_started_at_idx ON public.cn_battle_loadouts_default USING btree (account_id, tank_id, started_at);

CREATE INDEX cn_battle_loadouts_default_crew_role_skills_idx ON public.cn_battle_loadouts_default USING gin (crew_role_skills);

CREATE INDEX cn_battle_loadouts_default_opt_devices_idx ON public.cn_battle_loadouts_default USING gin (opt_devices);

CREATE INDEX cn_battle_loadouts_default_tank_id_started_at_idx ON public.cn_battle_loadouts_default USING btree (tank_id, started_at);

CREATE INDEX cn_battle_spots_map_idx ON public.cn_battle_spots USING btree (map_name, battle_type, started_at);

CREATE INDEX cn_battles_type_idx ON ONLY public.cn_battles USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2026_09_battle_type_started_at_idx ON public.cn_battles_2026_09 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_players_idx ON ONLY public.cn_battles USING gin (player_ids);

CREATE INDEX cn_battles_2026_09_player_ids_idx ON public.cn_battles_2026_09 USING gin (player_ids);

CREATE INDEX cn_battles_replay_idx ON ONLY public.cn_battles USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2026_09_replay_stored_at_idx ON public.cn_battles_2026_09 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_started_idx ON ONLY public.cn_battles USING btree (started_at);

CREATE INDEX cn_battles_2026_09_started_at_idx ON public.cn_battles_2026_09 USING btree (started_at);

CREATE INDEX cn_battles_2026_10_battle_type_started_at_idx ON public.cn_battles_2026_10 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2026_10_player_ids_idx ON public.cn_battles_2026_10 USING gin (player_ids);

CREATE INDEX cn_battles_2026_10_replay_stored_at_idx ON public.cn_battles_2026_10 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2026_10_started_at_idx ON public.cn_battles_2026_10 USING btree (started_at);

CREATE INDEX cn_battles_2026_11_battle_type_started_at_idx ON public.cn_battles_2026_11 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2026_11_player_ids_idx ON public.cn_battles_2026_11 USING gin (player_ids);

CREATE INDEX cn_battles_2026_11_replay_stored_at_idx ON public.cn_battles_2026_11 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2026_11_started_at_idx ON public.cn_battles_2026_11 USING btree (started_at);

CREATE INDEX cn_battles_2026_12_battle_type_started_at_idx ON public.cn_battles_2026_12 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2026_12_player_ids_idx ON public.cn_battles_2026_12 USING gin (player_ids);

CREATE INDEX cn_battles_2026_12_replay_stored_at_idx ON public.cn_battles_2026_12 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2026_12_started_at_idx ON public.cn_battles_2026_12 USING btree (started_at);

CREATE INDEX cn_battles_2027_01_battle_type_started_at_idx ON public.cn_battles_2027_01 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_01_player_ids_idx ON public.cn_battles_2027_01 USING gin (player_ids);

CREATE INDEX cn_battles_2027_01_replay_stored_at_idx ON public.cn_battles_2027_01 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_01_started_at_idx ON public.cn_battles_2027_01 USING btree (started_at);

CREATE INDEX cn_battles_2027_02_battle_type_started_at_idx ON public.cn_battles_2027_02 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_02_player_ids_idx ON public.cn_battles_2027_02 USING gin (player_ids);

CREATE INDEX cn_battles_2027_02_replay_stored_at_idx ON public.cn_battles_2027_02 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_02_started_at_idx ON public.cn_battles_2027_02 USING btree (started_at);

CREATE INDEX cn_battles_2027_03_battle_type_started_at_idx ON public.cn_battles_2027_03 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_03_player_ids_idx ON public.cn_battles_2027_03 USING gin (player_ids);

CREATE INDEX cn_battles_2027_03_replay_stored_at_idx ON public.cn_battles_2027_03 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_03_started_at_idx ON public.cn_battles_2027_03 USING btree (started_at);

CREATE INDEX cn_battles_2027_04_battle_type_started_at_idx ON public.cn_battles_2027_04 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_04_player_ids_idx ON public.cn_battles_2027_04 USING gin (player_ids);

CREATE INDEX cn_battles_2027_04_replay_stored_at_idx ON public.cn_battles_2027_04 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_04_started_at_idx ON public.cn_battles_2027_04 USING btree (started_at);

CREATE INDEX cn_battles_2027_05_battle_type_started_at_idx ON public.cn_battles_2027_05 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_05_player_ids_idx ON public.cn_battles_2027_05 USING gin (player_ids);

CREATE INDEX cn_battles_2027_05_replay_stored_at_idx ON public.cn_battles_2027_05 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_05_started_at_idx ON public.cn_battles_2027_05 USING btree (started_at);

CREATE INDEX cn_battles_2027_06_battle_type_started_at_idx ON public.cn_battles_2027_06 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_06_player_ids_idx ON public.cn_battles_2027_06 USING gin (player_ids);

CREATE INDEX cn_battles_2027_06_replay_stored_at_idx ON public.cn_battles_2027_06 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_06_started_at_idx ON public.cn_battles_2027_06 USING btree (started_at);

CREATE INDEX cn_battles_2027_07_battle_type_started_at_idx ON public.cn_battles_2027_07 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_07_player_ids_idx ON public.cn_battles_2027_07 USING gin (player_ids);

CREATE INDEX cn_battles_2027_07_replay_stored_at_idx ON public.cn_battles_2027_07 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_07_started_at_idx ON public.cn_battles_2027_07 USING btree (started_at);

CREATE INDEX cn_battles_2027_08_battle_type_started_at_idx ON public.cn_battles_2027_08 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_08_player_ids_idx ON public.cn_battles_2027_08 USING gin (player_ids);

CREATE INDEX cn_battles_2027_08_replay_stored_at_idx ON public.cn_battles_2027_08 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_08_started_at_idx ON public.cn_battles_2027_08 USING btree (started_at);

CREATE INDEX cn_battles_2027_09_battle_type_started_at_idx ON public.cn_battles_2027_09 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_09_player_ids_idx ON public.cn_battles_2027_09 USING gin (player_ids);

CREATE INDEX cn_battles_2027_09_replay_stored_at_idx ON public.cn_battles_2027_09 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_09_started_at_idx ON public.cn_battles_2027_09 USING btree (started_at);

CREATE INDEX cn_battles_2027_10_battle_type_started_at_idx ON public.cn_battles_2027_10 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_10_player_ids_idx ON public.cn_battles_2027_10 USING gin (player_ids);

CREATE INDEX cn_battles_2027_10_replay_stored_at_idx ON public.cn_battles_2027_10 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_10_started_at_idx ON public.cn_battles_2027_10 USING btree (started_at);

CREATE INDEX cn_battles_2027_11_battle_type_started_at_idx ON public.cn_battles_2027_11 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_11_player_ids_idx ON public.cn_battles_2027_11 USING gin (player_ids);

CREATE INDEX cn_battles_2027_11_replay_stored_at_idx ON public.cn_battles_2027_11 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_11_started_at_idx ON public.cn_battles_2027_11 USING btree (started_at);

CREATE INDEX cn_battles_2027_12_battle_type_started_at_idx ON public.cn_battles_2027_12 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2027_12_player_ids_idx ON public.cn_battles_2027_12 USING gin (player_ids);

CREATE INDEX cn_battles_2027_12_replay_stored_at_idx ON public.cn_battles_2027_12 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2027_12_started_at_idx ON public.cn_battles_2027_12 USING btree (started_at);

CREATE INDEX cn_battles_2028_01_battle_type_started_at_idx ON public.cn_battles_2028_01 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2028_01_player_ids_idx ON public.cn_battles_2028_01 USING gin (player_ids);

CREATE INDEX cn_battles_2028_01_replay_stored_at_idx ON public.cn_battles_2028_01 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2028_01_started_at_idx ON public.cn_battles_2028_01 USING btree (started_at);

CREATE INDEX cn_battles_2028_02_battle_type_started_at_idx ON public.cn_battles_2028_02 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2028_02_player_ids_idx ON public.cn_battles_2028_02 USING gin (player_ids);

CREATE INDEX cn_battles_2028_02_replay_stored_at_idx ON public.cn_battles_2028_02 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2028_02_started_at_idx ON public.cn_battles_2028_02 USING btree (started_at);

CREATE INDEX cn_battles_2028_03_battle_type_started_at_idx ON public.cn_battles_2028_03 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2028_03_player_ids_idx ON public.cn_battles_2028_03 USING gin (player_ids);

CREATE INDEX cn_battles_2028_03_replay_stored_at_idx ON public.cn_battles_2028_03 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2028_03_started_at_idx ON public.cn_battles_2028_03 USING btree (started_at);

CREATE INDEX cn_battles_2028_04_battle_type_started_at_idx ON public.cn_battles_2028_04 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2028_04_player_ids_idx ON public.cn_battles_2028_04 USING gin (player_ids);

CREATE INDEX cn_battles_2028_04_replay_stored_at_idx ON public.cn_battles_2028_04 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2028_04_started_at_idx ON public.cn_battles_2028_04 USING btree (started_at);

CREATE INDEX cn_battles_2028_05_battle_type_started_at_idx ON public.cn_battles_2028_05 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2028_05_player_ids_idx ON public.cn_battles_2028_05 USING gin (player_ids);

CREATE INDEX cn_battles_2028_05_replay_stored_at_idx ON public.cn_battles_2028_05 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2028_05_started_at_idx ON public.cn_battles_2028_05 USING btree (started_at);

CREATE INDEX cn_battles_2028_06_battle_type_started_at_idx ON public.cn_battles_2028_06 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2028_06_player_ids_idx ON public.cn_battles_2028_06 USING gin (player_ids);

CREATE INDEX cn_battles_2028_06_replay_stored_at_idx ON public.cn_battles_2028_06 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2028_06_started_at_idx ON public.cn_battles_2028_06 USING btree (started_at);

CREATE INDEX cn_battles_2028_07_battle_type_started_at_idx ON public.cn_battles_2028_07 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2028_07_player_ids_idx ON public.cn_battles_2028_07 USING gin (player_ids);

CREATE INDEX cn_battles_2028_07_replay_stored_at_idx ON public.cn_battles_2028_07 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2028_07_started_at_idx ON public.cn_battles_2028_07 USING btree (started_at);

CREATE INDEX cn_battles_2028_08_battle_type_started_at_idx ON public.cn_battles_2028_08 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2028_08_player_ids_idx ON public.cn_battles_2028_08 USING gin (player_ids);

CREATE INDEX cn_battles_2028_08_replay_stored_at_idx ON public.cn_battles_2028_08 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2028_08_started_at_idx ON public.cn_battles_2028_08 USING btree (started_at);

CREATE INDEX cn_battles_2028_09_battle_type_started_at_idx ON public.cn_battles_2028_09 USING btree (battle_type, started_at);

CREATE INDEX cn_battles_2028_09_player_ids_idx ON public.cn_battles_2028_09 USING gin (player_ids);

CREATE INDEX cn_battles_2028_09_replay_stored_at_idx ON public.cn_battles_2028_09 USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_2028_09_started_at_idx ON public.cn_battles_2028_09 USING btree (started_at);

CREATE INDEX cn_battles_default_battle_type_started_at_idx ON public.cn_battles_default USING btree (battle_type, started_at);

CREATE INDEX cn_battles_default_player_ids_idx ON public.cn_battles_default USING gin (player_ids);

CREATE INDEX cn_battles_default_replay_stored_at_idx ON public.cn_battles_default USING btree (replay_stored_at) WHERE (replay_key IS NOT NULL);

CREATE INDEX cn_battles_default_started_at_idx ON public.cn_battles_default USING btree (started_at);

CREATE INDEX cn_clan_boost_log_clan_idx ON public.cn_clan_boost_log USING btree (clan_id, activated_at);

CREATE INDEX cn_clan_boost_workflow_clan_idx ON public.cn_clan_boost_workflow USING btree (clan_id);

CREATE INDEX cn_clan_name_history_clan_id_idx ON public.cn_clan_name_history USING btree (clan_id);

CREATE INDEX cn_clan_name_history_tag_lower_idx ON public.cn_clan_name_history USING btree (lower(tag));

CREATE INDEX cn_clan_ratings_clan_idx ON public.cn_clan_ratings USING btree (clan_id);

CREATE INDEX cn_clan_ratings_metric_avg_idx ON public.cn_clan_ratings USING btree (metric, avg_value DESC);

CREATE INDEX cn_clan_recent_events_clan_created_idx ON public.cn_clan_recent_events USING btree (clan_id, created_at);

CREATE INDEX cn_clan_recruitment_languages_idx ON public.cn_clan_recruitment USING gin (languages);

CREATE INDEX cn_clan_refresh_queue_priority_queued_at_idx ON public.cn_clan_refresh_queue USING btree (priority, queued_at);

CREATE INDEX cn_clan_snapshots_clan_id_taken_at_idx ON public.cn_clan_snapshots USING btree (clan_id, taken_at);

CREATE INDEX cn_clanless_players_languages_idx ON public.cn_clanless_players USING gin (languages);

CREATE INDEX cn_clans_last_refreshed_at_idx ON public.cn_clans USING btree (last_refreshed_at);

CREATE INDEX cn_clans_stronghold_due_idx ON public.cn_clans USING btree (stronghold_due_at) WHERE (is_disbanded = false);

CREATE UNIQUE INDEX cn_clans_tag_lower_idx ON public.cn_clans USING btree (tag_lower) WHERE (is_disbanded = false);

CREATE INDEX cn_clans_tag_prefix_idx ON public.cn_clans USING btree (tag_lower text_pattern_ops);

CREATE INDEX cn_hof_boards_tank_idx ON public.cn_hof_boards USING btree (tank_id);

CREATE INDEX cn_hof_vehicle_rows_account_idx ON public.cn_hof_vehicle_rows USING btree (account_id, time_slice);

CREATE INDEX cn_maneuvers_clan_history_clan_idx ON public.cn_maneuvers_clan_history USING btree (clan_id, captured_at);

CREATE INDEX cn_maneuvers_clans_clan_idx ON public.cn_maneuvers_clans USING btree (clan_id);

CREATE INDEX cn_maneuvers_clans_event_place_idx ON public.cn_maneuvers_clans USING btree (event_name, place);

CREATE INDEX cn_maneuvers_player_history_account_idx ON public.cn_maneuvers_player_history USING btree (account_id, captured_at);

CREATE INDEX cn_maneuvers_players_account_idx ON public.cn_maneuvers_players USING btree (account_id);

CREATE INDEX cn_maneuvers_players_clan_idx ON public.cn_maneuvers_players USING btree (event_name, clan_id);

CREATE INDEX cn_maneuvers_players_event_place_idx ON public.cn_maneuvers_players USING btree (event_name, place);

CREATE INDEX cn_maneuvers_snapshots_event_idx ON public.cn_maneuvers_snapshots USING btree (event_name, captured_at);

CREATE INDEX cn_onslaught_daily_account_idx ON public.cn_onslaught_daily USING btree (account_id, day);

CREATE INDEX cn_onslaught_daily_event_day_idx ON public.cn_onslaught_daily USING btree (event_id, day);

CREATE INDEX cn_onslaught_rating_history_account_idx ON public.cn_onslaught_rating_history USING btree (account_id, captured_at);

CREATE INDEX cn_onslaught_rating_history_event_time_idx ON public.cn_onslaught_rating_history USING btree (event_id, captured_at);

CREATE INDEX cn_onslaught_ratings_account_idx ON public.cn_onslaught_ratings USING btree (account_id);

CREATE INDEX cn_onslaught_ratings_event_rank_idx ON public.cn_onslaught_ratings USING btree (event_id, rank);

CREATE INDEX cn_player_achievements_earned_idx ON public.cn_player_achievements USING btree (earned);

CREATE INDEX cn_player_achievements_updated_idx ON public.cn_player_achievements USING btree (updated_at);

CREATE UNIQUE INDEX cn_player_clan_history_account_id_idx ON public.cn_player_clan_history USING btree (account_id);

CREATE INDEX cn_player_garage_tank_idx ON public.cn_player_garage USING btree (tank_id);

CREATE INDEX cn_player_marks_3_total_idx ON public.cn_player_marks USING btree (marks_3_total DESC) WHERE (marks_3_total > 0);

CREATE INDEX cn_player_marks_languages_idx ON public.cn_player_marks USING gin (languages);

CREATE INDEX cn_player_name_history_account_id_idx ON public.cn_player_name_history USING btree (account_id);

CREATE INDEX cn_player_name_history_nickname_lower_idx ON public.cn_player_name_history USING btree (lower(nickname));

CREATE INDEX cn_player_period_ratings_languages_idx ON public.cn_player_period_ratings USING gin (languages);

CREATE INDEX cn_player_period_ratings_pr_idx ON public.cn_player_period_ratings USING btree (period, min_tier, pr DESC);

CREATE INDEX cn_player_period_ratings_wn7_idx ON public.cn_player_period_ratings USING btree (period, min_tier, wn7 DESC);

CREATE INDEX cn_player_period_ratings_wn8_idx ON public.cn_player_period_ratings USING btree (period, min_tier, wn8 DESC);

CREATE INDEX cn_player_period_ratings_wnx_idx ON public.cn_player_period_ratings USING btree (period, min_tier, wnx DESC);

CREATE INDEX cn_player_period_ratings_wtr_idx ON public.cn_player_period_ratings USING btree (period, min_tier, wtr DESC);

CREATE INDEX cn_player_ratings_languages_idx ON public.cn_player_ratings USING gin (languages);

CREATE INDEX cn_player_refresh_queue_priority_queued_at_idx ON public.cn_player_refresh_queue USING btree (priority, queued_at);

CREATE INDEX cn_player_tank_achievements_updated_idx ON public.cn_player_tank_achievements USING btree (updated_at);

CREATE INDEX cn_player_tier_window_ratings_pool_idx ON public.cn_player_tier_window_ratings USING btree (period, min_tier);

CREATE UNIQUE INDEX cn_players_account_id_idx ON public.cn_players USING btree (account_id);

CREATE INDEX cn_players_due_at_idx ON public.cn_players USING btree (due_at);

CREATE INDEX cn_players_due_idx ON public.cn_players USING btree (last_battle_at DESC, last_seen_at);

CREATE INDEX cn_players_first_snapshot_at_idx ON public.cn_players USING btree (first_snapshot_at) WHERE (first_snapshot_at IS NOT NULL);

CREATE INDEX cn_players_hr_idx ON public.cn_players USING btree (hr DESC NULLS LAST) WHERE (sh_battles >= 100);

CREATE INDEX cn_players_last_seen_idx ON public.cn_players USING btree (last_seen_at);

CREATE INDEX cn_players_lower_nickname_idx ON public.cn_players USING btree (lower(nickname));

CREATE INDEX cn_players_nickname_prefix_idx ON public.cn_players USING btree (lower(nickname) text_pattern_ops);

CREATE INDEX cn_portal_events_window_idx ON public.cn_portal_events USING btree (start_at, end_at);

CREATE INDEX cn_portal_monthly_events_window_idx ON public.cn_portal_monthly_events USING btree (start_date, end_date);

CREATE INDEX cn_server_online_sampled_at_idx ON public.cn_server_online USING btree (sampled_at);

CREATE INDEX cn_snapshots_clan_id_idx ON public.cn_player_snapshots USING btree (clan_id);

CREATE INDEX cn_snapshots_latest_membership_idx ON public.cn_player_snapshots USING btree (player_id, taken_at DESC, id DESC) INCLUDE (clan_id, battles) WHERE (clan_id IS NOT NULL);

CREATE UNIQUE INDEX cn_snapshots_player_id_battles_unique_idx ON public.cn_player_snapshots USING btree (player_id, battles);

CREATE INDEX cn_snapshots_player_id_taken_at_idx ON public.cn_player_snapshots USING btree (player_id, taken_at);

CREATE INDEX cn_snapshots_taken_at_idx ON public.cn_player_snapshots USING btree (taken_at);

CREATE INDEX cn_stronghold_ratings_clan_idx ON public.cn_stronghold_ratings USING btree (clan_id);

CREATE INDEX cn_stronghold_ratings_tp_sr_idx ON public.cn_stronghold_ratings USING btree (tier, period, sr DESC);

CREATE INDEX cn_tank_loadouts_crew_skills_idx ON public.cn_tank_loadouts USING gin (crew_skills);

CREATE INDEX cn_tank_loadouts_opt_devices_idx ON public.cn_tank_loadouts USING gin (opt_devices);

CREATE INDEX cn_tank_loadouts_tank_idx ON public.cn_tank_loadouts USING btree (tank_id);

CREATE INDEX cn_tank_modes_player_mode_idx ON public.cn_tank_modes USING btree (player_id, mode);

CREATE INDEX cn_tank_snapshots_player_taken_idx ON public.cn_tank_snapshots USING btree (player_id, taken_at);

CREATE INDEX cn_tournament_clan_ratings_rank_idx ON public.cn_tournament_clan_ratings USING btree (format, rank);

CREATE INDEX cn_tournament_groups_stage_idx ON public.cn_tournament_groups USING btree (stage_id, "order");

CREATE INDEX cn_tournament_groups_tournament_idx ON public.cn_tournament_groups USING btree (tournament_id);

CREATE INDEX cn_tournament_matches_group_idx ON public.cn_tournament_matches USING btree (group_id, round, "position");

CREATE INDEX cn_tournament_matches_team1_idx ON public.cn_tournament_matches USING btree (team_1_id);

CREATE INDEX cn_tournament_matches_team2_idx ON public.cn_tournament_matches USING btree (team_2_id);

CREATE INDEX cn_tournament_player_ratings_rank_idx ON public.cn_tournament_player_ratings USING btree (format, rank);

CREATE INDEX cn_tournament_stages_tournament_idx ON public.cn_tournament_stages USING btree (tournament_id, start_at);

CREATE INDEX cn_tournament_standings_team_idx ON public.cn_tournament_standings USING btree (team_id);

CREATE INDEX cn_tournament_standings_tournament_idx ON public.cn_tournament_standings USING btree (tournament_id, "position");

CREATE INDEX cn_tournament_team_players_account_idx ON public.cn_tournament_team_players USING btree (account_id);

CREATE INDEX cn_tournament_team_players_nickname_lower_idx ON public.cn_tournament_team_players USING btree (lower(nickname));

CREATE INDEX cn_tournament_team_players_tournament_idx ON public.cn_tournament_team_players USING btree (tournament_id);

CREATE INDEX cn_tournament_teams_clan_id_idx ON public.cn_tournament_teams USING btree (clan_id) WHERE (clan_id IS NOT NULL);

CREATE INDEX cn_tournament_teams_clan_pending_idx ON public.cn_tournament_teams USING btree (tournament_id) WHERE (clan_resolved_at IS NULL);

CREATE INDEX cn_tournament_teams_owner_idx ON public.cn_tournament_teams USING btree (owner_account_id);

CREATE INDEX cn_tournament_teams_tournament_idx ON public.cn_tournament_teams USING btree (tournament_id);

CREATE INDEX cn_tournaments_detail_sync_idx ON public.cn_tournaments USING btree (detail_synced_at);

CREATE INDEX cn_tournaments_start_idx ON public.cn_tournaments USING btree (start_at DESC);

CREATE INDEX cn_tournaments_status_start_idx ON public.cn_tournaments USING btree (status, start_at DESC);

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2026_09_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2026_09_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2026_09_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2026_09_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2026_09_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2026_10_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2026_10_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2026_10_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2026_10_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2026_10_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2026_11_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2026_11_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2026_11_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2026_11_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2026_11_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2026_12_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2026_12_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2026_12_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2026_12_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2026_12_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_01_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_01_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_01_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_01_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_01_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_02_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_02_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_02_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_02_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_02_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_03_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_03_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_03_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_03_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_03_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_04_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_04_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_04_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_04_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_04_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_05_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_05_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_05_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_05_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_05_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_06_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_06_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_06_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_06_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_06_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_07_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_07_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_07_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_07_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_07_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_08_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_08_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_08_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_08_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_08_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_09_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_09_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_09_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_09_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_09_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_10_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_10_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_10_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_10_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_10_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_11_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_11_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_11_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_11_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_11_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2027_12_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2027_12_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2027_12_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2027_12_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2027_12_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2028_01_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2028_01_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2028_01_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2028_01_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2028_01_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2028_02_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2028_02_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2028_02_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2028_02_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2028_02_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2028_03_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2028_03_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2028_03_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2028_03_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2028_03_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2028_04_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2028_04_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2028_04_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2028_04_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2028_04_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2028_05_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2028_05_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2028_05_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2028_05_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2028_05_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2028_06_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2028_06_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2028_06_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2028_06_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2028_06_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2028_07_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2028_07_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2028_07_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2028_07_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2028_07_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2028_08_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2028_08_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2028_08_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2028_08_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2028_08_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_2028_09_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_2028_09_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_2028_09_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_2028_09_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_2028_09_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_account_idx ATTACH PARTITION public.cn_battle_loadouts_default_account_id_tank_id_started_at_idx;

ALTER INDEX public.cn_battle_loadouts_skills_idx ATTACH PARTITION public.cn_battle_loadouts_default_crew_role_skills_idx;

ALTER INDEX public.cn_battle_loadouts_devices_idx ATTACH PARTITION public.cn_battle_loadouts_default_opt_devices_idx;

ALTER INDEX public.cn_battle_loadouts_pkey ATTACH PARTITION public.cn_battle_loadouts_default_pkey;

ALTER INDEX public.cn_battle_loadouts_tank_idx ATTACH PARTITION public.cn_battle_loadouts_default_tank_id_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2026_09_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2026_09_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2026_09_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2026_09_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2026_09_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2026_10_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2026_10_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2026_10_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2026_10_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2026_10_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2026_11_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2026_11_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2026_11_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2026_11_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2026_11_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2026_12_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2026_12_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2026_12_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2026_12_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2026_12_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_01_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_01_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_01_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_01_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_01_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_02_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_02_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_02_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_02_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_02_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_03_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_03_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_03_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_03_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_03_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_04_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_04_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_04_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_04_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_04_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_05_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_05_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_05_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_05_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_05_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_06_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_06_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_06_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_06_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_06_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_07_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_07_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_07_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_07_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_07_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_08_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_08_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_08_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_08_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_08_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_09_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_09_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_09_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_09_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_09_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_10_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_10_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_10_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_10_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_10_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_11_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_11_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_11_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_11_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_11_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2027_12_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2027_12_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2027_12_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2027_12_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2027_12_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2028_01_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2028_01_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2028_01_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2028_01_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2028_01_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2028_02_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2028_02_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2028_02_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2028_02_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2028_02_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2028_03_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2028_03_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2028_03_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2028_03_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2028_03_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2028_04_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2028_04_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2028_04_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2028_04_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2028_04_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2028_05_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2028_05_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2028_05_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2028_05_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2028_05_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2028_06_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2028_06_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2028_06_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2028_06_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2028_06_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2028_07_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2028_07_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2028_07_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2028_07_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2028_07_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2028_08_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2028_08_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2028_08_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2028_08_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2028_08_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_2028_09_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_2028_09_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_2028_09_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_2028_09_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_2028_09_started_at_idx;

ALTER INDEX public.cn_battles_type_idx ATTACH PARTITION public.cn_battles_default_battle_type_started_at_idx;

ALTER INDEX public.cn_battles_pkey ATTACH PARTITION public.cn_battles_default_pkey;

ALTER INDEX public.cn_battles_players_idx ATTACH PARTITION public.cn_battles_default_player_ids_idx;

ALTER INDEX public.cn_battles_replay_idx ATTACH PARTITION public.cn_battles_default_replay_stored_at_idx;

ALTER INDEX public.cn_battles_started_idx ATTACH PARTITION public.cn_battles_default_started_at_idx;

CREATE TRIGGER cn_clan_name_change BEFORE UPDATE ON public.cn_clans FOR EACH ROW WHEN ((((old.tag IS DISTINCT FROM new.tag) OR (old.name IS DISTINCT FROM new.name)) AND (btrim(old.tag) <> ''::text) AND (btrim(old.name) <> ''::text))) EXECUTE FUNCTION public.record_clan_name_change('cn_clan_name_history');

CREATE TRIGGER cn_player_name_change BEFORE UPDATE ON public.cn_players FOR EACH ROW WHEN (((old.nickname IS DISTINCT FROM new.nickname) AND (btrim(old.nickname) <> ''::text))) EXECUTE FUNCTION public.record_player_name_change('cn_player_name_history');

ALTER TABLE ONLY public.cn_clan_snapshots
    ADD CONSTRAINT cn_clan_snapshots_clan_id_fkey FOREIGN KEY (clan_id) REFERENCES public.cn_clans(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.cn_player_achievements
    ADD CONSTRAINT cn_player_achievements_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.cn_players(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.cn_player_archived_modes
    ADD CONSTRAINT cn_player_archived_modes_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.cn_players(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.cn_player_skirmish_tiers
    ADD CONSTRAINT cn_player_skirmish_tiers_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.cn_players(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.cn_player_snapshots
    ADD CONSTRAINT cn_player_snapshots_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.cn_players(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.cn_player_tank_achievements
    ADD CONSTRAINT cn_player_tank_achievements_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.cn_players(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.cn_tank_modes
    ADD CONSTRAINT cn_tank_modes_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.cn_players(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.cn_tank_snapshots
    ADD CONSTRAINT cn_tank_snapshots_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.cn_players(id) ON DELETE CASCADE;
