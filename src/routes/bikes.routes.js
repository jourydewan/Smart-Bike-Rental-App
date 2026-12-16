// ============================================================
// bikes.routes.js
// URL definitions for bikes. Mounted in app.js under /api/v1/bikes
// ============================================================

const express = require('express');
const { getBikeDetails } = require('../controllers/bikes.controller');
// authenticate = only logged-in users (valid JWT) can access these routes
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// RBK-03: GET /api/v1/bikes/:bikeId -> bike specifications + condition
router.get('/:bikeId', authenticate, getBikeDetails);

module.exports = router;
