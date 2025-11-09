const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createUser, findUserByEmail, findUserByUsername } = require('../dal/userDAL');
const { asyncHandler } = require('../middleware/errorHandler');
const { validate } = require('../middleware/validate');
const { registerSchema, loginSchema } = require('../validators/authValidators');
const { ConflictError, AuthenticationError } = require('../utils/errors');
const logger = require('../utils/logger');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'keyboardcat';

router.post('/register', validate(registerSchema), asyncHandler(async (req, res) => {
  const { username, name, email, password, bio, avatarUrl, department, interests, role } = req.body;
  
  logger.info('Registration attempt', { email, username });

  // Check if email or username already exists
  const existingEmail = await findUserByEmail(email);
  if (existingEmail) {
    throw new ConflictError('Email already in use');
  }

  const existingUsername = await findUserByUsername(username);
  if (existingUsername) {
    throw new ConflictError('Username already in use');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await createUser({
    username,
    name: name || username,
    email,
    passwordHash,
    bio,
    avatarUrl,
    department,
    interests,
    role
  });
  
  logger.success('User registered', { userId: user._id, email: user.email });
  
  return res.status(201).json({
    success: true,
    message: 'User registered successfully',
    user
  });
}));

router.post('/login', validate(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  
  logger.auth('Login attempt', { email });

  const user = await findUserByEmail(email);
  if (!user) {
    throw new AuthenticationError('Invalid credentials');
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    throw new AuthenticationError('Invalid credentials');
  }

  const token = jwt.sign(
    { id: user._id.toString(), role: user.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
  
  logger.success('User logged in', { userId: user._id, email: user.email });
  
  return res.json({ 
    success: true,
    message: 'Login successful',
    token, 
    user 
  });
}));

module.exports = router;
