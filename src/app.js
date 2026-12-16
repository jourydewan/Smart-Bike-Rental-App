const express = require('express');
const cors = require('cors');
const usersRoutes = require('./routes/users.routes');
const stationsRoutes = require('./routes/stations.routes');
const bikesRoutes = require('./routes/bikes.routes');
const errorHandler = require('./middleware/errorHandler');
// const rentalsRoutes = require('./routes/rentals.routes');
// const paymentsRoutes = require('./routes/payments.routes');
// const reportsRoutes = require('./routes/reports.routes');
// const adminRoutes = require('./routes/admin.routes');
// const ownersRoutes = require('./routes/owners.routes');

const app = express();

app.use(cors());
app.use(express.json());

// Sprint 1 — auth (spec path is /api/v1/auth; /api/v1/user kept for backwards compatibility)
app.use('/api/v1/auth', usersRoutes);
app.use('/api/v1/user', usersRoutes);

// Sprint 2 — campus map & bike discovery
app.use('/api/v1/stations', stationsRoutes);
app.use('/api/v1/bikes', bikesRoutes);

// unknown route
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// must be registered LAST
app.use(errorHandler);

module.exports = app;
