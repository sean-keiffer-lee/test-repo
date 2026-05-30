---
agent: developer
workflow_id: wf-05-30-2026-002
task_id: task-auth-implement
status: completed
handoff_to: []
confidence: high
timestamp: 05-30-2026 15:30
---

# JWT Authentication — Backend Implementation

## Summary

Implemented JWT authentication replacing the static API key system. Created User model with bcrypt, auth routes (register/login/refresh/logout with token rotation), JWT middleware, and user-scoped expense queries.

## Files Changed

| File | Action | Description |
|------|--------|-------------|
| `models/User.js` | created | User schema, bcrypt pre-save hook, comparePassword method |
| `routes/auth.js` | created | Register, login, refresh (rotation + replay detection), logout |
| `middleware/auth.js` | replaced | JWT Bearer verification, injects req.user |
| `models/Expense.js` | modified | Added userId field (required, indexed, ref: User) |
| `routes/expenses.js` | modified | All queries scoped by req.user.id |
| `server.js` | modified | Removed apiKeyAuth, wired /api/auth, updated CORS headers |
| `package.json` | modified | Added jsonwebtoken ^9.0.2, bcrypt ^5.1.1 |
| `.env.example` | modified | Added JWT env vars, removed API_KEY |

## Key Implementation Details

- Refresh token rotation: old hash deleted on use, new one stored
- Replay detection: if a used token is presented again, ALL user tokens are revoked
- Login rate limiter: 5 attempts per 15 minutes
- Logout is idempotent (always 200)
- Expired tokens cleaned up during login/refresh operations
- Summary endpoint uses MongoDB aggregation with ObjectId cast

## Notes for Next Task (task-auth-frontend)

The frontend needs:
1. Login/register forms
2. Store access token in memory (JS variable), refresh token in localStorage
3. Auto-refresh interceptor: on 401 "Token expired", call /api/auth/refresh, retry original request
4. Add Authorization: Bearer header to all /api/expenses requests
5. Logout button that calls /api/auth/logout and clears tokens
6. Hide expense UI until authenticated, show auth forms instead
