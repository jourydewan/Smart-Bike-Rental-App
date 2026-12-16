// ============================================================
// app.js
// Builds the Express application: global middleware + all route groups + error handling.
// server.js imports this and starts listening on a port.
// ============================================================

const express = require('express');
const cors = require('cors');
const usersRoutes = require('./routes/users.routes');       // Sprint 1: register / validate-email / login
const stationsRoutes = require('./routes/stations.routes'); // Sprint 2: nearest stations, bikes at a station
const bikesRoutes = require('./routes/bikes.routes');       // Sprint 2: bike details
const errorHandler = require('./middleware/errorHandler');  // turns thrown errors into JSON responses
// Future sprints — uncomment when implemented:
// const rentalsRoutes = require('./routes/rentals.routes');
// const paymentsRoutes = require('./routes/payments.routes');
// const reportsRoutes = require('./routes/reports.routes');
// const adminRoutes = require('./routes/admin.routes');
// const ownersRoutes = require('./routes/owners.routes');

const app = express();

app.use(cors());         // allow the frontend (different origin) to call the API
app.use(express.json()); // parse JSON request bodies into req.body

// Sprint 1 — auth.
// The spec uses /api/v1/auth/...; /api/v1/user is kept so anything already using it doesn't break.
app.use('/api/v1/auth', usersRoutes);
app.use('/api/v1/user', usersRoutes);

// Sprint 2 — campus map & bike discovery
app.use('/api/v1/stations', stationsRoutes);
app.use('/api/v1/bikes', bikesRoutes);

// Catch-all: any URL that didn't match a route above returns a JSON 404
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Central error handler — must be registered LAST so it catches errors from all routes.
// HttpError -> its own status (e.g. 404); anything else -> 500 Internal Server Error.
app.use(errorHandler);

module.exports = app;
