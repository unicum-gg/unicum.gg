-- The column cn_vehicles was missing against its EU twin. Split out of 0164
-- because an ALTER needs ACCESS EXCLUSIVE, so it waits on any open reader
-- (the nightly backup holds one for hours) and queues everything behind it.
-- Apply when no long transaction is running; it fails fast rather than waits.

SET lock_timeout = '10s';

ALTER TABLE public.cn_vehicles ADD COLUMN IF NOT EXISTS event_role text;
