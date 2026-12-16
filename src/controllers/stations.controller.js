// ============================================================
// stations.controller.js
// HTTP layer for stations (Sprint 2: RBK-01, RBK-02).
// Controllers: read the request -> validate input -> call the service -> send the response.
// Any error thrown by a service (e.g. HttpError 404) is passed automatically
// to errorHandler, because Express 5 forwards rejected async handlers.
// ============================================================

const {
  findNearestStations,
  findAvailableBikesAtStation,
} = require('../services/stations.service');

const DEFAULT_LIMIT = 5; // how many stations /nearest returns if the client doesn't send "limit"
const MAX_LIMIT = 20;    // upper cap so a client cannot request huge result sets

// Helper: turn a query-string value into a number.
// Returns NaN for missing/empty values so validation fails
// (Number('') would otherwise be 0, which looks like a valid coordinate).
function parseNumber(value) {
  if (value === undefined || value === null || String(value).trim() === '') return NaN;
  return Number(value);
}

// Helper: true only for whole numbers >= 1 written as plain digits (e.g. "5", not "5.2", "-1", "abc", "0")
function isPositiveInt(value) {
  return /^[1-9]\d*$/.test(String(value));
}

/**
 * RBK-01
 * GET /api/v1/stations/nearest?lat=..&lng=..&limit=..&radius=..
 * Returns the closest stations that have available bikes.
 */
async function getNearestStations(req, res) {
  const lat = parseNumber(req.query.lat);
  const lng = parseNumber(req.query.lng);

  // lat & lng are required and must be real numbers
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ message: 'lat and lng query parameters are required and must be numbers' });
  }
  // they must also be valid coordinates on Earth
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ message: 'lat must be between -90 and 90, lng between -180 and 180' });
  }

  // Optional "limit": how many stations to return (default 5, capped at 20)
  let limit = DEFAULT_LIMIT;
  if (req.query.limit !== undefined) {
    if (!isPositiveInt(req.query.limit)) {
      return res.status(400).json({ message: 'limit must be a positive integer' });
    }
    limit = Math.min(Number(req.query.limit), MAX_LIMIT);
  }

  // Optional "radius" in km: only include stations within this distance (null = any distance)
  let radiusKm = null;
  if (req.query.radius !== undefined) {
    radiusKm = parseNumber(req.query.radius);
    if (!Number.isFinite(radiusKm) || radiusKm <= 0) {
      return res.status(400).json({ message: 'radius must be a positive number (km)' });
    }
  }

  const stations = await findNearestStations({ lat, lng, limit, radiusKm });

  // 200 even when no stations are found (empty array), so the map can show "no bikes nearby"
  return res.status(200).json({
    origin: { lat, lng }, // echo back the rider's position
    count: stations.length,
    stations,
  });
}

/**
 * RBK-02
 * GET /api/v1/stations/:stationId/bikes
 * Lists all available bikes docked at the given station.
 */
async function getStationBikes(req, res) {
  const { stationId } = req.params;

  // Reject ids like "abc", "0", "-3" before touching the database
  if (!isPositiveInt(stationId)) {
    return res.status(400).json({ message: 'stationId must be a positive integer' });
  }

  // Service throws HttpError(404) if the station doesn't exist -> handled by errorHandler
  const data = await findAvailableBikesAtStation(Number(stationId));
  return res.status(200).json(data);
}

module.exports = { getNearestStations, getStationBikes };
