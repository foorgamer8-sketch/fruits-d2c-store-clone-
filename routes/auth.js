const express = require('express');
const router = express.Router();

// In-memory users store
const users = [];
let currentUser = null;

// POST /api/auth/register - Register a new user
router.post('/register', (req, res) => {
  const { name, email, phone } = req.body;

  if (!name || (!email && !phone)) {
    return res.status(400).json({
      success: false,
      message: 'Name and either email or phone number are required'
    });
  }

  const identifier = email || phone;
  const identifierType = email ? 'email' : 'phone';

  // Check if user already exists
  const existing = users.find(u => u.email === email || u.phone === phone);
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email/phone already exists. Please login instead.'
    });
  }

  const user = {
    id: Date.now(),
    name,
    email: email || null,
    phone: phone || null,
    createdAt: new Date().toISOString()
  };

  users.push(user);
  currentUser = user;

  res.json({
    success: true,
    data: user,
    message: `Welcome to FreshMart, ${name}!`
  });
});

// POST /api/auth/login - Login with email or phone
router.post('/login', (req, res) => {
  const { email, phone } = req.body;

  if (!email && !phone) {
    return res.status(400).json({
      success: false,
      message: 'Email or phone number is required'
    });
  }

  const user = users.find(u =>
    (email && u.email === email) || (phone && u.phone === phone)
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'No account found. Please register first.'
    });
  }

  currentUser = user;

  res.json({
    success: true,
    data: user,
    message: `Welcome back, ${user.name}!`
  });
});

// GET /api/auth/me - Get current user
router.get('/me', (req, res) => {
  if (!currentUser) {
    return res.json({ success: false, data: null, message: 'Not logged in' });
  }
  res.json({ success: true, data: currentUser });
});

// POST /api/auth/logout - Logout
router.post('/logout', (req, res) => {
  currentUser = null;
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;
