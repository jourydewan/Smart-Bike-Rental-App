const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const SALT_ROUNDS = 10;

async function getUserById(studentId) {
  const result = await pool.query(
    'SELECT student_id, name, email, phone, verified FROM users WHERE student_id = $1',
    [studentId]
  );

  return result.rows[0] || null;
}


async function registerUser({ fullName, email, password, phone, student_id }) {
  // 1. Check if the email is already registered
  const existingUser = await pool.query(
    'SELECT student_id FROM users WHERE email = $1',
    [email.toLowerCase().trim()]
  );

  if (existingUser.rows.length > 0) {
    const error = new Error('Email is already registered');
    error.statusCode = 409;
    throw error;
  }

  // 2. Hash the password
  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  // 3. Insert the new rider into the users table
  const result = await pool.query(
    `INSERT INTO users ("student_id", "name", "email", "phone","password_hash")
     VALUES ($1, $2, $3, $4, $5)
     RETURNING "student_id", "name", "email", "phone"`,
    [student_id, fullName, email, phone ? phone.trim()   : null, password_hash]
  );

  const user = result.rows[0];

  // 4. Sign a JWT matching the payload structure expected by your `authenticate` middleware
  const token = jwt.sign(
    // FIX (Sprint 2): was { sub: user.id, role: user.role } — neither field exists on the users table,
    // so the token had sub = undefined and failed on protected routes. Now uses the real primary key.
    // role 'rider' lets authorize()/requireRole() work later (admins/owners in future sprints).
    { sub: user.student_id, role: 'rider' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return { user, token };
}


async function loginUserData({ email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const plainPassword = String(password || '');

  if (!normalizedEmail || !plainPassword) {
    const error = new Error('Email and password are required');
    error.statusCode = 400;
    throw error;
  }

  const result = await pool.query(
    // FIX (Sprint 2): "verified" added to the SELECT so it can be put in the token
    `SELECT "student_id", "name", "email", "phone", "verified", "password_hash"
     FROM users
     WHERE "email" = $1`,
    [normalizedEmail]
  );

  const userRecord = result.rows[0];

  if (!userRecord || !userRecord.password_hash) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(
    plainPassword,
    userRecord.password_hash
  );

  if (!isPasswordValid) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  const user = {
    student_id: userRecord.student_id,
    name: userRecord.name,
    email: userRecord.email,
    phone: userRecord.phone,
  };

  const token = jwt.sign(
    // FIX (Sprint 2): added role so login tokens match register tokens,
    // and read "verified" from userRecord (user object didn't contain it, so it was always false).
    { sub: user.student_id, role: 'rider', verified: Boolean(userRecord.verified) },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return { user, token };
}


module.exports = { getUserById, registerUser,loginUserData };