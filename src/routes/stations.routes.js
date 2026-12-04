const express = require('express');
const { getNearestStations, getStationBikes } = require('../controllers/stations.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// NOTE: '/nearest' must stay ABOVE '/:stationId/...' routes.
router.get('/nearest', authenticate, getNearestStations);        // RBK-01
router.get('/:stationId/bikes', authenticate, getStationBikes);  // RBK-02

module.exports = router;
