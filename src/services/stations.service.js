// ============================================================
// stations.service.js
// Database layer for stations (Sprint 2: RBK-01, RBK-02).
// Services only talk to the database and shape the data.
// They do NOT read req/res — that is the controller's job.
// ============================================================

// Shared PostgreSQL connection pool (configured from DATABASE_URL in .env)
const pool = require('../config/db');
// Custom error class carrying an HTTP status; errorHandler turns it into a JSON response
const HttpError = require('../utils/httpError');

// SQL snippet that computes the distance in KILOMETRES between the rider and a station
// using the Haversine formula (straight-line distance on a sphere).
//   $1 = rider latitude, $2 = rider longitude, s = the station row
//   6371 = Earth's radius in km
// We use plain SQL math so no extra extension (like PostGIS) is needed.
const DISTANCE_KM_SQL = `
  6371 * 2 * ASIN(SQRT(
    POWER(SIN(RADIANS(s.latitude - $1) / 2), 2) +
    COS(RADIANS($1)) * COS(RADIANS(s.latitude)) *
    POWER(SIN(RADIANS(s.longitude - $2) / 2), 2)
  ))`;

/**
 * RBK-01: Find the nearest stations that currently have at least one Available bike.
 *
 * @param {number} lat       rider latitude
 * @param {number} lng       rider longitude
 * @param {number} limit     max number of stations to return
 * @param {number|null} radiusKm  only return stations within this distance (null = no limit)
 * @returns {Array} stations sorted from closest to farthest
 */
async function findNearestStations({ lat, lng, limit, radiusKm }) {
  const result = await pool.query(
    `SELECT *
     FROM (
       -- Inner query: one row per station + how many Available bikes it has + its distance
       SELECT s.station_id,
              s.name,
              s.latitude,
              s.longitude,
              s.capacity,
              COUNT(b.bike_id)::INT AS available_bikes,   -- number of available bikes docked here
              ${DISTANCE_KM_SQL} AS distance_km           -- distance from rider to station
       FROM stations s
       -- INNER JOIN (not LEFT JOIN) so stations with ZERO available bikes are dropped automatically
       JOIN bikes b
         ON b.station_id = s.station_id
        AND b.status = 'Available'
       GROUP BY s.station_id
     ) AS nearby
     -- Optional radius filter: if $4 is NULL the condition is always true
     WHERE ($4::FLOAT IS NULL OR distance_km <= $4::FLOAT)
     ORDER BY distance_km ASC   -- closest station first
     LIMIT $3`,                 // never return more than "limit" stations
    [lat, lng, limit, radiusKm] // $1, $2, $3, $4 — parameterised to prevent SQL injection
  );

  // Convert DB rows (snake_case, DECIMAL returned as strings) into clean camelCase JSON
  return result.rows.map((row) => ({
    stationId: row.station_id,
    name: row.name,
    latitude: Number(row.latitude),     // pg returns DECIMAL as string -> convert to number
    longitude: Number(row.longitude),
    capacity: row.capacity,
    availableBikes: row.available_bikes,
    distanceKm: Math.round(Number(row.distance_km) * 1000) / 1000, // round to 3 decimals (metres precision)
  }));
}

/**
 * RBK-02: List all Available bikes docked at one station.
 *
 * @param {number} stationId
 * @returns {{station, count, bikes}}
 * @throws {HttpError} 404 if the station does not exist
 */
async function findAvailableBikesAtStation(stationId) {
  // Step 1: make sure the station exists (so we can return 404 instead of an empty list)
  const stationResult = await pool.query(
    `SELECT station_id, name, latitude, longitude, capacity
     FROM stations
     WHERE station_id = $1`,
    [stationId]
  );

  const station = stationResult.rows[0];
  if (!station) {
    throw new HttpError(404, 'Station not found');
  }

  // Step 2: get only bikes that are docked here AND Available
  // (Damaged / Under Maintenance / Inactive / Rented bikes are hidden from riders)
  const bikesResult = await pool.query(
    `SELECT bike_id, model, bike_type, gear_count, condition, status
     FROM bikes
     WHERE station_id = $1
       AND status = 'Available'
     ORDER BY bike_id`,
    [stationId]
  );

  // Step 3: shape the response. An empty bikes list is still a valid 200 response.
  return {
    station: {
      stationId: station.station_id,
      name: station.name,
      latitude: Number(station.latitude),
      longitude: Number(station.longitude),
      capacity: station.capacity,
    },
    count: bikesResult.rows.length, // how many available bikes were found
    bikes: bikesResult.rows.map((b) => ({
      bikeId: b.bike_id,
      model: b.model,
      bikeType: b.bike_type,
      gearCount: b.gear_count,
      condition: b.condition,
      status: b.status,
    })),
  };
}

module.exports = { findNearestStations, findAvailableBikesAtStation };
