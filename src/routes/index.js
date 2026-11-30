const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const stationsRoutes = require('./stations.routes');
const bikesRoutes = require('./bikes.routes');
const rentalsRoutes = require('./rentals.routes');
const paymentsRoutes = require('./payments.routes');
const reportsRoutes = require('./reports.routes');
const adminRoutes = require('./admin.routes');
const ownerRoutes = require('./owners.routes');

router.use('/auth', authRoutes);
router.use('/stations', stationsRoutes);
router.use('/bikes', bikesRoutes);
router.use('/rentals', rentalsRoutes);
router.use('/payments', paymentsRoutes);
router.use('/reports', reportsRoutes);
router.use('/admin', adminRoutes);
router.use('/owners', ownerRoutes);

module.exports = router;