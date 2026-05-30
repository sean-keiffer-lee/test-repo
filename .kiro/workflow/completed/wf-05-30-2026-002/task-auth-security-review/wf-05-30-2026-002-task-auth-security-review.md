---
agent: security-reviewer
workflow_id: wf-05-30-2026-002
task_id: task-auth-security-review
status: completed
handoff_to: [developer]
confidence: high
timestamp: 05-30-2026 16:30
---

# Security Review: JWT Authentication Implementation

## Summary

The authentication implementation follows solid security patterns — refresh token rotation with replay detection, bcrypt password hashing, rate limiting, and proper user-scoping. However, there are medium-severity issues around frontend token storage (localStorage XSS exposure), missing algorithm pinning in JWT verification, a race condition in token rotation, and gaps in rate limiting coverage that should be addressed before production.

## Vulnerabilities Found

| ID | Severity | Description | Location | Remediation |
|----|----------|-------------|----------|-------------|
| V-1 | High | **Refresh token in localStorage vulnerable to XSS.** Any XSS gives attacker persistent access. | `public/app.js` | Move refresh token to `HttpOnly`, `Secure`, `SameSite=Strict` cookie. |
| V-2 | Medium | **No explicit algorithm in `jwt.verify()`.** Risk of algorithm confusion if library behavior changes. | `middleware/auth.js`, `routes/auth.js` | Add `{ algorithms: ['HS256'] }` to all `jwt.verify()` calls. |
| V-3 | Medium | **Race condition in refresh token rotation.** Concurrent requests trigger false replay detection, wiping all sessions. | `routes/auth.js` (refresh endpoint) | Implement short grace period for recently-rotated tokens. |
| V-4 | Medium | **Registration endpoint lacks rate limiting.** Allows automated mass account creation. | `routes/auth.js` | Apply rate limiter (3-5 req/IP/15min) to `/register`. |
| V-5 | Medium | **Refresh endpoint lacks dedicated rate limiting.** Only global 100/15min applies. | `routes/auth.js` | Apply stricter limiter (10-20 req/IP/15min) to `/refresh`. |
| V-6 | Low | **Email enumeration via registration.** 409 response reveals existing accounts. | `routes/auth.js` | Return generic message or accept risk. |
| V-7 | Low | **No max limit on stored refresh tokens per user.** Array grows unbounded. | `models/User.js` | Cap at 10 tokens, remove oldest on overflow. |
| V-8 | Low | **JWT secret strength not validated at startup.** Weak secrets could reach production. | `routes/auth.js` | Fail fast if secrets < 32 characters. |
| V-9 | Info | **`atob()` for JWT decoding.** Doesn't handle URL-safe base64 edge cases. | `public/app.js` | Use proper base64url decoder. |

## Overall Risk: Medium

Core architecture is sound. Highest-impact issue (V-1) requires an XSS vulnerability to exploit, and CSP + mongoSanitize reduce that likelihood. Remaining issues are defense-in-depth gaps.

## Positive Findings

- Refresh token rotation with replay detection — correctly implemented
- Separate access/refresh secrets — prevents token type confusion
- Token type validation on refresh endpoint
- Bcrypt with configurable salt rounds (default 12)
- Timing-safe login responses (same error for wrong email/password)
- Refresh tokens stored as SHA-256 hashes, not plaintext
- Rate limiting on login (5/15min)
- User-scoped queries prevent IDOR
- Helmet + CSP + CORS whitelist + mongoSanitize
- Access token in memory only (not localStorage)
- Expired token cleanup on login/refresh
- Generic error messages in production

## Priority Remediation

1. **[High] V-1** — Move refresh token to HttpOnly cookie
2. **[Medium] V-2** — Pin JWT algorithm to HS256
3. **[Medium] V-3** — Grace period for token rotation race condition
4. **[Medium] V-4/V-5** — Rate limit register and refresh endpoints
5. **[Low] V-7** — Cap refresh token array at 10
6. **[Low] V-8** — Validate secret strength at startup

## Recommendations

- Add CSRF protection if moving to cookie-based refresh tokens
- Wipe all refresh tokens on password change
- Add audit logging for auth events (login, failed login, refresh, logout)
- Pin dependency versions exactly in package.json
- Consider shorter refresh token TTL (24-48h) for finance app sensitivity
- Add `iss` and `aud` claims to JWT payload
