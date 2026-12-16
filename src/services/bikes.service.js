// ============================================================
// bikes.service.js
// Database layer for bikes (Sprint 2: RBK-03).
// ============================================================

// Shared PostgreSQL connection pool
const pool = require('../config/db');
// Error with an HTTP status code; handled centrally by errorHandler middleware
const HttpError = require('../utils/httpError');

/**
 * RBK-03: Get the full specifications and current condition of one bike.
 *
 * @param {number} bikeId
 * @returns {object} bike details (specs, status, condition, location, station, owner)
 * @throws {HttpError} 404 if the bike does not exist
 */
async function findBikeById(bikeId) {
  const result = await pool.query(
    `SELECT b.bike_id,
            b.qr_code,
            b.model,
            b.bike_type,          -- spec: Standard / Electric / Mountain / City
            b.gear_count,         -- spec: number of gears
            b.status,             -- availability: Available / Rented / Damaged / ...
            b.condition,          -- physical condition: Excellent / Good / Fair / Needs Service
            b.last_maintenance,   -- date of last service
            b.latitude,
            b.longitude,
            s.station_id,
            s.name  AS station_name,
            o.owner_id,
            o.name  AS owner_name
     FROM bikes b
     -- LEFT JOIN: a rented bike has no station (station_id is NULL) but must still be returned
     LEFT JOIN stations s ON s.station_id = b.station_id
     -- INNER JOIN: every bike always has an owner (owner_id is NOT NULL)
     JOIN owners o        ON o.owner_id   = b.owner_id
     WHERE b.bike_id = $1`,
    [bikeId]
  );

  const b = result.rows[0];
  if (!b) {
    throw new HttpError(404, 'Bike not found');
  }

  // Group related fields into nested objects so the frontend can use them easily
  return {
    bikeId: b.bike_id,
    qrCode: b.qr_code,
    model: b.model,
    specifications: {
      bikeType: b.bike_type,
      gearCount: b.gear_count,
    },
    status: b.status,
    isAvailable: b.status === 'Available', // quick boolean so the app knows if it can be rented
    condition: b.condition,
    lastMaintenance: b.last_maintenance,
    location: {
      // DECIMAL comes back as a string from pg -> convert, but keep null if not set
      latitude: b.latitude === null ? null : Number(b.latitude),
      longitude: b.longitude === null ? null : Number(b.longitude),
    },
    // null when the bike is not docked (e.g. currently rented)
    station: b.station_id
      ? { stationId: b.station_id, name: b.station_name }
      : null,
    owner: { ownerId: b.owner_id, name: b.owner_name },
  };
}

module.exports = { findBikeById };
