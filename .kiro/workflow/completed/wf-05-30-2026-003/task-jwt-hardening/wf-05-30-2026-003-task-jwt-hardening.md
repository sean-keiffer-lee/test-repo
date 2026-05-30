---
agent: developer
workflow_id: wf-05-30-2026-003
task_id: task-jwt-hardening
status: completed
handoff_to: []
confidence: high
timestamp: 05-30-2026 17:00
---

# JWT Hardening — Quick Fixes

## Summary

Applied 5 security fixes from the review: algorithm pinning, secret validation, rate limiters on register/refresh, and refresh token array cap.

## Changes

| Fix | File | Description |
|-----|------|-------------|
| V-2 | `middleware/auth.js` | Added `algorithms: ['HS256']` to jwt.verify() |
| V-2 | `routes/auth.js` | Added `algorithm: 'HS256'` to jwt.sign(), `algorithms: ['HS256']` to all verify() calls |
| V-4 | `routes/auth.js` | Added `registerLimiter` (5 req/15min) to POST /register |
| V-5 | `routes/auth.js` | Added `refreshLimiter` (15 req/15min) to POST /refresh |
| V-7 | `routes/auth.js` | Cap `refreshTokens` array at 10, remove oldest on overflow |
| V-8 | `server.js` | Validate JWT_ACCESS_SECRET and JWT_REFRESH_SECRET >= 32 chars at startup, fail fast |
