const pool = require('../config/db');
const HttpError = require('../utils/httpError');

// Haversine distance (km) between the rider ($1 lat, $2 lng) and a station row "s".
const DISTANCE_KM_SQL = `
  6371 * 2 * ASIN(SQRT(
    POWER(SIN(RADIANS(s.latitude - $1) / 2), 2) +
    COS(RADIANS($1)) * COS(RADIANS(s.latitude)) *
    POWER(SIN(RADIANS(s.longitude - $2) / 2), 2)
  ))`;

/**
 * RBK-01: nearest stations that currently have at least one Available bike.
 * radiusKm is optional (null = no limit).
 */
async function findNearestStations({ lat, lng, limit, radiusKm }) {
  const result = await pool.query(
    `SELECT *
     FROM (
       SELECT s.station_id,
              s.name,
              s.latitude,
              s.longitude,
              s.capacity,
              COUNT(b.bike_id)::INT AS available_bikes,
              ${DISTANCE_KM_SQL} AS distance_km
       FROM stations s
       JOIN bikes b
         ON b.station_id = s.station_id
        AND b.status = 'Available'
       GROUP BY s.station_id
     ) AS nearby
     WHERE ($4::FLOAT IS NULL OR distance_km <= $4::FLOAT)
     ORDER BY distance_km ASC
     LIMIT $3`,
    [lat, lng, limit, radiusKm]
  );

  return result.rows.map((row) => ({
    stationId: row.station_id,
    name: row.name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    capacity: row.capacity,
    availableBikes: row.available_bikes,
    distanceKm: Math.round(Number(row.distance_km) * 1000) / 1000,
  }));
}

/**
 * RBK-02: all Available bikes docked at one station.
 * Throws 404 if the station does not exist.
 */
async function findAvailableBikesAtStation(stationId) {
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

  const bikesResult = await pool.query(
    `SELECT bike_id, model, bike_type, gear_count, condition, status
     FROM bikes
     WHERE station_id = $1
       AND status = 'Available'
     ORDER BY bike_id`,
    [stationId]
  );

  return {
    station: {
      stationId: station.station_id,
      name: station.name,
      latitude: Number(station.latitude),
      longitude: Number(station.longitude),
      capacity: station.capacity,
    },
    count: bikesResult.rows.length,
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
