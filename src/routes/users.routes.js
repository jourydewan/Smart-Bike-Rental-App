const express = require('express');
const { getUser,register, validateEmail,loginUser } = require('../controllers/users.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/validate-email', validateEmail);
router.post('/login', loginUser);
module.exports = router;