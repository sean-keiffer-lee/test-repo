require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const cookieParser = require('cookie-parser');
const path = require('path');
const jwtAuth = require('./middleware/auth');

// --- Validate JWT secrets at startup ---
const requiredSecrets = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
for (const key of requiredSecrets) {
  if (!process.env[key] || process.env[key].length < 32) {
    console.error(`FATAL: ${key} must be set and at least 32 characters.`);
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// --- Security Middleware ---

// Helmet: sets secure HTTP headers (XSS protection, no-sniff, HSTS, etc.)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://cdn.jsdelivr.net", "https://unpkg.com"],
      workerSrc: ["'self'", "blob:"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", "https://*.tessdata.org", "https://cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'"]
    }
  }
}));

// CORS: restrict origins in production
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:3000'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || !isProduction) {
      return callback(null, true);
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400
}));

// Rate limiting: prevent abuse
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', apiLimiter);

// Body parsing with size limits
app.use(express.json({ limit: '10mb' }));

// Cookie parser (for HttpOnly refresh token cookie)
app.use(cookieParser());

// Mongo injection prevention
app.use(mongoSanitize());

// --- Static files ---
app.use(express.static(path.join(__dirname, 'public')));

// --- Routes ---
// Auth routes (public — no JWT required)
app.use('/api/auth', require('./routes/auth'));

// Protected routes (JWT required)
app.use('/api/expenses', jwtAuth, require('./routes/expenses'));

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// --- Global error handler ---
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: isProduction ? 'Internal server error' : err.message });
});

// --- Connect and start ---
mongoose.connect(process.env.MONGODB_URI, {
  autoIndex: isProduction ? false : true
})
  .then(() => {
    console.log('Connected to MongoDB Atlas');
    app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
