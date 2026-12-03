const express = require('express');
const cors = require('cors');
const usersRoutes = require('./routes/users.routes');
// const authRoutes = require('./auth.routes');
// const stationsRoutes = require('./stations.routes');
// const bikesRoutes = require('./bikes.routes');
// const rentalsRoutes = require('./rentals.routes');
// const paymentsRoutes = require('./payments.routes');
// const reportsRoutes = require('./reports.routes');
// const adminRoutes = require('./admin.routes');
// const ownersRoutes = require('./owners.routes');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/v1/user', usersRoutes);

// app.get('/api', console.log("app is runnin"));
module.exports = app;