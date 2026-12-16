const express = require('express');
const { getBikeDetails } = require('../controllers/bikes.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/:bikeId', authenticate, getBikeDetails); // RBK-03

module.exports = router;
