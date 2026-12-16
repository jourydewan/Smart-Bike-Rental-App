const {
  findNearestStations,
  findAvailableBikesAtStation,
} = require('../services/stations.service');

const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 20;

function parseNumber(value) {
  if (value === undefined || value === null || String(value).trim() === '') return NaN;
  return Number(value);
}

function isPositiveInt(value) {
  return /^[1-9]\d*$/.test(String(value));
}

// GET /api/v1/stations/nearest?lat=..&lng=..&limit=..&radius=..   (RBK-01)
async function getNearestStations(req, res) {
  const lat = parseNumber(req.query.lat);
  const lng = parseNumber(req.query.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ message: 'lat and lng query parameters are required and must be numbers' });
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ message: 'lat must be between -90 and 90, lng between -180 and 180' });
  }

  let limit = DEFAULT_LIMIT;
  if (req.query.limit !== undefined) {
    if (!isPositiveInt(req.query.limit)) {
      return res.status(400).json({ message: 'limit must be a positive integer' });
    }
    limit = Math.min(Number(req.query.limit), MAX_LIMIT);
  }

  let radiusKm = null;
  if (req.query.radius !== undefined) {
    radiusKm = parseNumber(req.query.radius);
    if (!Number.isFinite(radiusKm) || radiusKm <= 0) {
      return res.status(400).json({ message: 'radius must be a positive number (km)' });
    }
  }

  const stations = await findNearestStations({ lat, lng, limit, radiusKm });

  return res.status(200).json({
    origin: { lat, lng },
    count: stations.length,
    stations,
  });
}

// GET /api/v1/stations/:stationId/bikes   (RBK-02)
async function getStationBikes(req, res) {
  const { stationId } = req.params;

  if (!isPositiveInt(stationId)) {
    return res.status(400).json({ message: 'stationId must be a positive integer' });
  }

  const data = await findAvailableBikesAtStation(Number(stationId));
  return res.status(200).json(data);
}

module.exports = { getNearestStations, getStationBikes };
