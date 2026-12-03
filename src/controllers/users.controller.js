const { getUserById } = require('../services/users.service');
const { registerUser, loginUserData} = require('../services/users.service');

async function getUser(req, res) {
  try {
    const { id } = req.params;

    // student_id is VARCHAR(8). If it's always digits, use /^\d{8}$/ instead.
    if (!/^[A-Za-z0-9]{8}$/.test(id)) {
      return res.status(400).json({ message: 'Invalid student ID' });
    }

    const student = await getUserById(id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    return res.status(200).json({ student });
  } catch (error) {
    console.error('Error fetching student:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function register(req, res, next) {
  try {
    const { fullName, email, password, phone,student_id } = req.body;

    if (!fullName || !email || !password|| !student_id
    ) {
      return res.status(400).json({
        message: 'fullName, email, and password are required',
      });
    }

    const { user, token } = await registerUser({
      fullName,
      email,
      password,
      phone,
      student_id
    });

    return res.status(201).json({
      message: 'Rider account registered successfully',
      user,
      token,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }

    // Handle PostgreSQL unique violation (e.g., race condition on email)
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    return next(err);
  }
}

const DOMAIN = '@student.giu-uni.de';
const DOMAIN_LENGTH = DOMAIN.length;

async function validateEmail(req, res, next) {
  try {
    const rawEmail = req.body?.email ?? req.query?.email;

    if (!rawEmail || typeof rawEmail !== 'string') {
      return res.status(400).json({
        eligible: false,
        message: 'email is required and must be a string',
      });
    }

    const email = rawEmail.trim().toLowerCase();

    const suffix = email.slice(-DOMAIN_LENGTH);
    const localPart = email.slice(0, -DOMAIN_LENGTH);

    const hasValidLocalPart = localPart.length >= 6;
    const matchesDomain = suffix === DOMAIN;
    const isValid = hasValidLocalPart && matchesDomain;

    return res.status(200).json({
      eligible: isValid,
      email,
      localPart,
      suffix,
      message: isValid
        ? 'Email is valid and eligible'
        : 'Email does not meet length or domain requirements',
    });
  } catch (err) {
    return next(err);
  }
}


async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'email and password are required',
      });
    }

    const { user, token } = await loginUserData({ email, password });

    return res.status(200).json({
      message: 'Login successful',
      user,
      token,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }

    return next(err);
  }
}

module.exports = { getUser , register, validateEmail, loginUser};

