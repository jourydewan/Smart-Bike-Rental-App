const pool = require('../config/db');
const HttpError = require('../utils/httpError');

/**
 * RBK-03: full specifications + current condition of one bike.
 * Throws 404 if the bike does not exist.
 */
async function findBikeById(bikeId) {
  const result = await pool.query(
    `SELECT b.bike_id,
            b.qr_code,
            b.model,
            b.bike_type,
            b.gear_count,
            b.status,
            b.condition,
            b.last_maintenance,
            b.latitude,
            b.longitude,
            s.station_id,
            s.name  AS station_name,
            o.owner_id,
            o.name  AS owner_name
     FROM bikes b
     LEFT JOIN stations s ON s.station_id = b.station_id
     JOIN owners o        ON o.owner_id   = b.owner_id
     WHERE b.bike_id = $1`,
    [bikeId]
  );

  const b = result.rows[0];
  if (!b) {
    throw new HttpError(404, 'Bike not found');
  }

  return {
    bikeId: b.bike_id,
    qrCode: b.qr_code,
    model: b.model,
    specifications: {
      bikeType: b.bike_type,
      gearCount: b.gear_count,
    },
    status: b.status,
    isAvailable: b.status === 'Available',
    condition: b.condition,
    lastMaintenance: b.last_maintenance,
    location: {
      latitude: b.latitude === null ? null : Number(b.latitude),
      longitude: b.longitude === null ? null : Number(b.longitude),
    },
    station: b.station_id
      ? { stationId: b.station_id, name: b.station_name }
      : null,
    owner: { ownerId: b.owner_id, name: b.owner_name },
  };
}

module.exports = { findBikeById };
