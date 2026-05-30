---
agent: developer
workflow_id: wf-05-30-2026-003
task_id: task-httponly-cookie
status: completed
handoff_to: []
confidence: high
timestamp: 05-30-2026 17:15
---

# HttpOnly Cookie + Rotation Grace Period

## Summary

Moved refresh token from localStorage to an HttpOnly, Secure, SameSite=Strict cookie. Added a 10-second grace period for concurrent refresh requests to prevent false replay detection. Removed all localStorage token handling from frontend.

## Changes

| File | Description |
|------|-------------|
| `routes/auth.js` | Login sets HttpOnly cookie; refresh reads from `req.cookies`; logout clears cookie; 10s grace period on rotation |
| `server.js` | Added `cookie-parser` middleware, `credentials: true` in CORS |
| `package.json` | Added `cookie-parser ^1.4.6` |
| `public/app.js` | Removed localStorage usage; all fetch calls use `credentials: 'same-origin'`; session restore tries refresh (cookie sent automatically) |

## Security Improvements

- **V-1 resolved**: Refresh token no longer accessible to JavaScript (XSS-proof)
- **V-3 resolved**: 10-second grace period prevents false replay detection from concurrent tab refreshes
- Cookie scoped to `/api/auth` path only (not sent on expense API calls)
- `SameSite=Strict` prevents CSRF (cookie not sent on cross-origin requests)
- `Secure` flag enforced in production (HTTPS only)

## Notes

- For Capacitor mobile builds: the HttpOnly cookie approach works with same-origin WebView requests. If the mobile app uses a different origin, it will need to fall back to the body-based refresh token approach (add a conditional path).
- The grace period uses `createdAt` on the most recent token entry to detect if rotation just happened.
