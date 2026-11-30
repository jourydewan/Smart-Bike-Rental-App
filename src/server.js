require('dotenv').config();
const app = require('./app');
const pool = require('./config/db');

pool.query('SELECT NOW()')
  .then(() => {
    app.listen(process.env.PORT || 3000, () => {
      console.log(`Server running on port ${process.env.PORT || 3000}`);
    });
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });