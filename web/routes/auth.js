const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');

const router = express.Router();

const MAX_REFRESH_TOKENS = 10;
const ROTATION_GRACE_MS = 10000; // 10-second grace period for concurrent refresh requests

// --- Rate Limiters ---
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later.' }
});

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many registration attempts, please try again later.' }
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many refresh attempts, please try again later.' }
});

// --- Helpers ---
function generateAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m', algorithm: 'HS256' }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d', algorithm: 'HS256' }
  );
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

const isProduction = process.env.NODE_ENV === 'production';

function setRefreshCookie(res, token) {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
}

function clearRefreshCookie(res) {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    path: '/api/auth'
  });
}

// POST /api/auth/register
router.post('/register', registerLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const user = new User({ email, password });
    await user.save();

    res.status(201).json({ message: 'Registration successful' });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    if (err.name === 'ValidationError') {
      const message = Object.values(err.errors).map(e => e.message).join(', ');
      return res.status(400).json({ error: message });
    }
    console.error('Registration error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    const tokenHash = hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    user.refreshTokens.push({ tokenHash, expiresAt });
    user.refreshTokens = user.refreshTokens.filter(rt => rt.expiresAt > new Date());

    if (user.refreshTokens.length > MAX_REFRESH_TOKENS) {
      user.refreshTokens.sort((a, b) => a.createdAt - b.createdAt);
      user.refreshTokens = user.refreshTokens.slice(-MAX_REFRESH_TOKENS);
    }

    await user.save();

    // Set refresh token as HttpOnly cookie (for web)
    setRefreshCookie(res, refreshToken);

    // Return refreshToken in body too (for native apps that can't use cookies)
    res.json({ accessToken, refreshToken, expiresIn: 900 });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/refresh
router.post('/refresh', refreshLimiter, async (req, res) => {
  try {
    // Read refresh token from HttpOnly cookie (web) or request body (native fallback)
    const refreshToken = (req.cookies && req.cookies.refreshToken) || req.body.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token required' });
    }

    // Track whether this is a body-based request (native) to return token in response
    const isBodyBased = !!(req.body.refreshToken && !(req.cookies && req.cookies.refreshToken));

    let payload;
    try {
      payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, {
        algorithms: ['HS256']
      });
    } catch (err) {
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    if (payload.type !== 'refresh') {
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Invalid token type' });
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const tokenHash = hashToken(refreshToken);

    const storedTokenIndex = user.refreshTokens.findIndex(
      rt => rt.tokenHash === tokenHash
    );

    if (storedTokenIndex === -1) {
      // Grace period check: was this token recently rotated?
      // If the token was rotated within ROTATION_GRACE_MS, it's a concurrent request, not replay.
      // We check if any token was created within the grace window.
      const now = Date.now();
      const recentlyRotated = user.refreshTokens.some(
        rt => rt.createdAt && (now - new Date(rt.createdAt).getTime()) < ROTATION_GRACE_MS
      );

      if (recentlyRotated) {
        // Concurrent request during rotation — issue new access token with existing refresh
        const latestToken = user.refreshTokens[user.refreshTokens.length - 1];
        if (latestToken) {
          const newAccessToken = generateAccessToken(user);
          // Don't rotate again — keep existing cookie valid
          return res.json({ accessToken: newAccessToken, expiresIn: 900 });
        }
      }

      // Not within grace period — genuine replay attack. Revoke ALL tokens.
      user.refreshTokens = [];
      await user.save();
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Refresh token revoked — please login again' });
    }

    // Remove the old token (rotation)
    user.refreshTokens.splice(storedTokenIndex, 1);

    // Generate new token pair
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    const newTokenHash = hashToken(newRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    user.refreshTokens.push({ tokenHash: newTokenHash, expiresAt });

    user.refreshTokens = user.refreshTokens.filter(rt => rt.expiresAt > new Date());

    await user.save();

    // Set new refresh token cookie (for web)
    setRefreshCookie(res, newRefreshToken);

    // Return refreshToken in body for native apps
    const response = { accessToken: newAccessToken, expiresIn: 900 };
    if (isBodyBased) response.refreshToken = newRefreshToken;
    res.json(response);
  } catch (err) {
    console.error('Refresh error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res) => {
  try {
    // Read from cookie (web) or body (native fallback)
    const refreshToken = (req.cookies && req.cookies.refreshToken) || req.body.refreshToken;

    if (!refreshToken) {
      clearRefreshCookie(res);
      return res.status(200).json({ message: 'Logged out' });
    }

    let payload;
    try {
      payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, {
        algorithms: ['HS256'],
        ignoreExpiration: true
      });
    } catch (err) {
      clearRefreshCookie(res);
      return res.status(200).json({ message: 'Logged out' });
    }

    const user = await User.findById(payload.sub);
    if (user) {
      const tokenHash = hashToken(refreshToken);
      user.refreshTokens = user.refreshTokens.filter(rt => rt.tokenHash !== tokenHash);
      await user.save();
    }

    clearRefreshCookie(res);
    res.json({ message: 'Logged out' });
  } catch (err) {
    console.error('Logout error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
