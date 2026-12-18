const asyncHandler = require('express-async-handler');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Business = require('../models/Business');
const { generateAccessToken, generateRefreshToken } = require('../utils/generateToken');

function sendAuth(res, user, status = 200) {
  res.status(status).json({
    success: true,
    accessToken: generateAccessToken(user._id, user.role),
    refreshToken: generateRefreshToken(user._id),
    user: user.toSafeObject()
  });
}

// @route POST /api/auth/register   (public)
// Customers sign up with name/email/password. Providers also send
// businessName, category and city, which creates a pending business.
const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, businessName, category, city } = req.body;

  if (!name || !email || !password) {
    res.status(400); throw new Error('Name, email and password are required');
  }
  if (password.length < 6) {
    res.status(400); throw new Error('Password must be at least 6 characters');
  }
  if (await User.findOne({ email: email.toLowerCase() })) {
    res.status(409); throw new Error('An account with this email already exists');
  }

  const finalRole = role === 'business' ? 'business' : 'user'; // admins are created via seed only
  if (finalRole === 'business' && (!businessName || !category || !city)) {
    res.status(400); throw new Error('businessName, category and city are required for providers');
  }

  const user = await User.create({ name, email, phone, password, city, role: finalRole });
  if (finalRole === 'business') {
    await Business.create({ owner: user._id, name: businessName, category, city });
  }
  sendAuth(res, user, 201);
});

// @route POST /api/auth/login   (public)
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) { res.status(400); throw new Error('Email and password are required'); }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    res.status(401); throw new Error('Invalid email or password');
  }
  if (user.status === 'suspended') {
    res.status(403); throw new Error('Account suspended');
  }
  sendAuth(res, user);
});

// @route POST /api/auth/refresh
const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) { res.status(400); throw new Error('Refresh token required'); }
  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) throw new Error('gone');
    res.json({ success: true, accessToken: generateAccessToken(user._id, user.role) });
  } catch (err) {
    res.status(401); throw new Error('Invalid or expired refresh token');
  }
});

// @route GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toSafeObject() });
});

module.exports = { register, login, refresh, getMe };
