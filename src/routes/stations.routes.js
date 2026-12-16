// ============================================================
// stations.routes.js
// URL definitions for stations. Mounted in app.js under /api/v1/stations
// ============================================================

const express = require('express');
const { getNearestStations, getStationBikes } = require('../controllers/stations.controller');
// authenticate = checks the "Authorization: Bearer <token>" header; returns 401 if missing/invalid
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// IMPORTANT: '/nearest' must stay ABOVE any '/:stationId' route.
// Otherwise Express would treat the word "nearest" as a stationId.

// RBK-01: GET /api/v1/stations/nearest?lat=..&lng=..  -> nearest stations with available bikes
router.get('/nearest', authenticate, getNearestStations);

// RBK-02: GET /api/v1/stations/:stationId/bikes      -> available bikes at one station
router.get('/:stationId/bikes', authenticate, getStationBikes);

module.exports = router;
