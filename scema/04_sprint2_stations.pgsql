-- ============================================================
-- Sprint 2: Campus Map & Bike Discovery (RBK-01, RBK-02, RBK-03)
-- Run AFTER 01, 02, 03. Safe to re-run (uses IF NOT EXISTS / ON CONFLICT).
-- ============================================================

-- 1. stations: official docking stations on campus (RBK-01, RBK-02)
CREATE TABLE IF NOT EXISTS stations (
    "station_id" SERIAL PRIMARY KEY,
    "name" VARCHAR(50) NOT NULL UNIQUE,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,
    "capacity" INT NOT NULL DEFAULT 10,

    CHECK ("latitude" BETWEEN -90 AND 90),
    CHECK ("longitude" BETWEEN -180 AND 180),
    CHECK ("capacity" > 0)
);

-- 2. link each bike to the station it is docked at
--    NULL = not docked (e.g. currently rented / out for repair)
ALTER TABLE bikes
ADD COLUMN IF NOT EXISTS "station_id" INT
    REFERENCES stations("station_id") ON DELETE SET NULL;

-- 3. bike specifications & physical condition (RBK-03)
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS "bike_type" VARCHAR(20) NOT NULL DEFAULT 'Standard';
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS "gear_count" INT NOT NULL DEFAULT 1;
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS "condition" VARCHAR(20) NOT NULL DEFAULT 'Good';
ALTER TABLE bikes ADD COLUMN IF NOT EXISTS "last_maintenance" DATE;

ALTER TABLE bikes DROP CONSTRAINT IF EXISTS check_bikes_type;
ALTER TABLE bikes ADD CONSTRAINT check_bikes_type
CHECK ("bike_type" IN ('Standard', 'Electric', 'Mountain', 'City'));

ALTER TABLE bikes DROP CONSTRAINT IF EXISTS check_bikes_gear_count;
ALTER TABLE bikes ADD CONSTRAINT check_bikes_gear_count
CHECK ("gear_count" >= 1);

ALTER TABLE bikes DROP CONSTRAINT IF EXISTS check_bikes_condition;
ALTER TABLE bikes ADD CONSTRAINT check_bikes_condition
CHECK ("condition" IN ('Excellent', 'Good', 'Fair', 'Needs Service'));

-- speeds up "available bikes at station X"
CREATE INDEX IF NOT EXISTS idx_bikes_station_status ON bikes ("station_id", "status");

-- ============================================================
-- Seed data
-- ============================================================

-- GIU New Administrative Capital campus (approximate coordinates)
INSERT INTO stations ("name", "latitude", "longitude", "capacity") VALUES
    ('Main Gate',          30.028500, 31.491300, 12),
    ('Building A',         30.030100, 31.493600, 10),
    ('Library',            30.031200, 31.495800, 8),
    ('Sports Complex',     30.025400, 31.488900, 10),
    ('Student Dorms',      30.033000, 31.490200, 15)
ON CONFLICT ("name") DO NOTHING;

-- attach existing seeded bikes (from 03_seed_data) to stations + specs
UPDATE bikes SET "station_id" = (SELECT station_id FROM stations WHERE name = 'Main Gate'),
    "bike_type" = 'City', "gear_count" = 7, "condition" = 'Excellent', "last_maintenance" = '2026-11-01'
WHERE "qr_code" = 'QR-BIKE-1001';

UPDATE bikes SET "station_id" = NULL,  -- rented, so not docked
    "bike_type" = 'Standard', "gear_count" = 3, "condition" = 'Good', "last_maintenance" = '2026-10-20'
WHERE "qr_code" = 'QR-BIKE-1002';

UPDATE bikes SET "station_id" = (SELECT station_id FROM stations WHERE name = 'Sports Complex'),
    "bike_type" = 'Mountain', "gear_count" = 21, "condition" = 'Needs Service', "last_maintenance" = '2026-09-05'
WHERE "qr_code" = 'QR-BIKE-1003';

-- more bikes so every endpoint has something to return
INSERT INTO bikes ("owner_id", "qr_code", "model", "status", "latitude", "longitude",
                   "station_id", "bike_type", "gear_count", "condition", "last_maintenance")
SELECT v.owner_id, v.qr_code, v.model, v.status, s.latitude, s.longitude,
       s.station_id, v.bike_type, v.gear_count, v.condition, v.last_maintenance::DATE
FROM (VALUES
    (1, 'QR-BIKE-1004', 'UrbanCruiser X1',    'Available', 'Main Gate',      'City',     7,  'Good',      '2026-11-10'),
    (2, 'QR-BIKE-1005', 'VoltRide E3',        'Available', 'Building A',     'Electric', 8,  'Excellent', '2026-11-20'),
    (2, 'QR-BIKE-1006', 'Campus commuter V2', 'Available', 'Building A',     'Standard', 3,  'Fair',      '2026-10-01'),
    (3, 'QR-BIKE-1007', 'EcoStep Lite',       'Available', 'Library',        'Standard', 1,  'Good',      '2026-11-15'),
    (3, 'QR-BIKE-1008', 'TrailMaster 500',    'Damaged',   'Library',        'Mountain', 21, 'Needs Service', '2026-08-12'),
    (1, 'QR-BIKE-1009', 'VoltRide E3',        'Inactive',  'Student Dorms',  'Electric', 8,  'Fair',      '2026-07-30')
) AS v(owner_id, qr_code, model, status, station_name, bike_type, gear_count, condition, last_maintenance)
JOIN stations s ON s.name = v.station_name
ON CONFLICT ("qr_code") DO NOTHING;

-- Resulting map:
--   Main Gate      -> 2 available (1001, 1004)
--   Building A     -> 2 available (1005, 1006)
--   Library        -> 1 available (1007), 1 damaged (1008)
--   Sports Complex -> 0 available (1003 under maintenance)  -> hidden from /nearest
--   Student Dorms  -> 0 available (1009 inactive)           -> hidden from /nearest
