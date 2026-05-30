---
agent: solution-architect
workflow_id: wf-05-30-2026-002
task_id: task-auth-design
status: completed
handoff_to: []
confidence: high
timestamp: 05-30-2026 14:00
---

# JWT Authentication Design — Finance Tracker

## Summary

Replace the static API key middleware with per-user JWT authentication using access/refresh token pairs, bcrypt password hashing, and user-scoped expense queries.

## Architecture Overview

The design introduces a User model, auth routes (register/login/refresh/logout), and a JWT middleware that replaces `apiKeyAuth`. All `/api/expenses` queries are scoped to the authenticated user via a `userId` field on the Expense schema. Refresh tokens are stored hashed in MongoDB for rotation and revocation.

**Pattern:** Stateless access tokens (short-lived) + server-side refresh token tracking (long-lived, rotatable).

## Auth Flow Diagram

```
┌──────────┐         ┌──────────┐         ┌──────────┐
│  Client  │         │  Server  │         │ MongoDB  │
└────┬─────┘         └────┬─────┘         └────┬─────┘
     │                     │                     │
     │  POST /api/auth/register                  │
     │  {email, password}  │                     │
     │────────────────────>│  bcrypt.hash(pw)    │
     │                     │────────────────────>│ save User
     │                     │<────────────────────│
     │  201 {message}      │                     │
     │<────────────────────│                     │
     │                     │                     │
     │  POST /api/auth/login                     │
     │  {email, password}  │                     │
     │────────────────────>│  bcrypt.compare     │
     │                     │  sign accessToken   │
     │                     │  sign refreshToken  │
     │                     │────────────────────>│ save hashed RT
     │  200 {accessToken,  │<────────────────────│
     │       refreshToken} │                     │
     │<────────────────────│                     │
     │                     │                     │
     │  GET /api/expenses  │                     │
     │  Authorization:     │                     │
     │  Bearer <access>    │                     │
     │────────────────────>│  jwt.verify         │
     │                     │  query w/ userId    │
     │                     │────────────────────>│
     │                     │<────────────────────│
     │  200 {expenses}     │                     │
     │<────────────────────│                     │
     │                     │                     │
     │  POST /api/auth/refresh                   │
     │  {refreshToken}     │                     │
     │────────────────────>│  verify RT sig      │
     │                     │  compare hash in DB │
     │                     │  rotate: new RT     │
     │                     │────────────────────>│ replace hashed RT
     │  200 {accessToken,  │<────────────────────│
     │       refreshToken} │                     │
     │<────────────────────│                     │
     │                     │                     │
     │  POST /api/auth/logout                    │
     │  {refreshToken}     │                     │
     │────────────────────>│  delete RT from DB  │
     │                     │────────────────────>│
     │  200 {message}      │<────────────────────│
     │<────────────────────│                     │
```

## Data Models

### User Model (`models/User.js`)

```javascript
const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email format']
  },
  password: {
    type: String,
    required: true,
    minlength: 8
  },
  refreshTokens: [{
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });
```

**Indexes:**
- `email`: unique index (enforced by `unique: true`)
- `refreshTokens.expiresAt`: TTL index for automatic cleanup (optional, or use a cron)

**Pre-save hook:** Hash password with bcrypt (saltRounds: 12) on creation/modification.

### Expense Model Changes

Add `userId` field:

```javascript
userId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User',
  required: true,
  index: true
}
```

All queries in `routes/expenses.js` must filter by `userId: req.user.id`.

## Interfaces & Contracts

### POST /api/auth/register

**Request:**
```json
{ "email": "user@example.com", "password": "min8chars" }
```

**Response 201:**
```json
{ "message": "Registration successful" }
```

**Errors:** 400 (validation), 409 (email exists)

### POST /api/auth/login

**Request:**
```json
{ "email": "user@example.com", "password": "min8chars" }
```

**Response 200:**
```json
{
  "accessToken": "<jwt>",
  "refreshToken": "<jwt>",
  "expiresIn": 900
}
```

**Errors:** 401 (invalid credentials)

### POST /api/auth/refresh

**Request:**
```json
{ "refreshToken": "<jwt>" }
```

**Response 200:**
```json
{
  "accessToken": "<jwt>",
  "refreshToken": "<jwt>",
  "expiresIn": 900
}
```

**Errors:** 401 (invalid/expired/revoked token)

**Rotation logic:** Old refresh token hash is deleted, new one is stored. If a previously-used token is presented (replay attack), revoke ALL tokens for that user.

### POST /api/auth/logout

**Request:**
```json
{ "refreshToken": "<jwt>" }
```

**Response 200:**
```json
{ "message": "Logged out" }
```

### Protected Routes

All `/api/expenses` endpoints require:
```
Authorization: Bearer <accessToken>
```

## JWT Token Strategy

| Property | Access Token | Refresh Token |
|----------|-------------|---------------|
| Expiry | 15 minutes | 7 days |
| Secret | `JWT_ACCESS_SECRET` | `JWT_REFRESH_SECRET` |
| Payload | `{ sub: userId, email }` | `{ sub: userId, type: "refresh" }` |
| Storage (client) | Memory (JS variable) | localStorage |
| Storage (server) | None (stateless) | Hash in User.refreshTokens |

**Why separate secrets:** Prevents a leaked refresh token from being used as an access token and vice versa.

**Client storage:** Store access token in memory (JS variable) to limit XSS exposure. Store refresh token in localStorage — acceptable trade-off for this app's threat model given existing CSP headers.

## Middleware Design

### `middleware/auth.js` (replacement)

```javascript
const jwt = require('jsonwebtoken');

function jwtAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    return res.status(401).json({ error: message });
  }
}

module.exports = jwtAuth;
```

**Integration in server.js:**
```javascript
// Remove apiKeyAuth
// Add:
app.use('/api/auth', require('./routes/auth'));
app.use('/api/expenses', jwtAuth, require('./routes/expenses'));
```

## Components

| Component | Responsibility |
|-----------|---------------|
| `models/User.js` | User schema, password hashing hook |
| `routes/auth.js` | Register, login, refresh, logout |
| `middleware/auth.js` | JWT verification, req.user injection |
| `models/Expense.js` | Add userId field |
| `routes/expenses.js` | Scope all queries by req.user.id |
| `public/app.js` | Token storage, auto-refresh, auth UI |

## Migration Strategy

1. Add `userId` field as optional initially (`required: false`)
2. Create migration script (`scripts/migrate-add-user.js`): create default admin user, tag all existing expenses
3. After migration, make `userId` required
4. Remove `API_KEY` env var, update CORS `allowedHeaders` to `Authorization`

## Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `JWT_ACCESS_SECRET` | Signs access tokens | 64+ char random string |
| `JWT_REFRESH_SECRET` | Signs refresh tokens | 64+ char random string |
| `JWT_ACCESS_EXPIRY` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRY` | Refresh token TTL | `7d` |
| `BCRYPT_SALT_ROUNDS` | Password hashing cost | `12` |

**Remove after migration:** `API_KEY`

## Dependencies to Add

| Package | Version | Purpose |
|---------|---------|---------|
| `jsonwebtoken` | `^9.0.2` | JWT sign/verify |
| `bcrypt` | `^5.1.1` | Password hashing |

## Security Considerations

- Refresh token rotation with replay detection (revoke all on reuse)
- Bcrypt cost factor 12 (~250ms hash time)
- Short access token expiry (15m) limits damage window
- Separate secrets compartmentalize token types
- Auth rate limiter: 5 attempts/15min on login endpoint
- Generic "Invalid credentials" on login failure (no email enumeration)
- Input validation: email format + password min 8 chars
- Access token in memory (not localStorage) reduces XSS surface
- HTTPS by default on Render
- 30s clock skew leeway in jwt.verify

## Technical Risks

| Risk | Mitigation |
|------|-----------|
| localStorage refresh token vulnerable to XSS | CSP headers restrict script sources; future: httpOnly cookie |
| Migration script fails mid-way | Make idempotent (skip already-tagged docs) |
| Clock skew on Render | 30s leeway in jwt.verify options |

## Implementation Order

1. User model + bcrypt pre-save hook
2. Auth routes (register, login, refresh, logout)
3. JWT middleware (replace apiKeyAuth)
4. Update Expense model (add userId)
5. Update expense routes (scope by req.user.id)
6. Frontend auth UI + token handling
7. Migration script

## Recommendations

- Add auth rate limiter: `rateLimit({ windowMs: 15*60*1000, max: 5 })` on login
- Test: token expiry, refresh rotation, replay detection, multi-user isolation
- Security review: token leakage in error responses, CORS header updates
