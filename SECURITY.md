# Security — Nexus Commerce

## Authentication

- JWT access (15m) + rotating refresh (7d)
- Cookies: `httpOnly`, `Secure`, `SameSite=None` (prod), signed, partitioned
- Session store: Redis (fast) + MongoDB (fallback)
- Refresh rotation with 2s grace window for concurrent tabs (logged via `logger.info` when accepted)
- Replay detection → full token family revocation
- WebAuthn passkeys via `@simplewebauthn/server` v10+ (add/list/remove in `AccountPage`; `credentialID` and `credentialPublicKey` are never serialized)
- Google OAuth 2.0 (PKCE)
- Password reset: 32-byte token, 15-min TTL, single-use, revokes all sessions; SMTP dispatched synchronously with `try/catch`
- Email verification: 32-byte token, 24h TTL; SMTP dispatched synchronously with `try/catch`

## Authorization

- 4-tier RBAC: `customer` / `support_agent` / `merchant_admin` / `super_admin`
- Role-based middleware only — no email-equality bypasses (`adminMiddleware`, `requireRoles`, `protectMasterRecord`, and `chat.controller.js` `checkIsStaff` all check roles only)
- `MASTER_OWNER_EMAIL` used ONLY for protection (immutability in `ownerImmunityGuard` / `staff.controller.js`) + bootstrap (auto-elevation on sign-in)
- `ownerImmunityGuard` — master owner cannot be demoted or deleted
- `protectMasterRecord` fails closed (`503`) on database lookup errors
- Session revocation on role change / staff removal via shared `revokeUserSessions` helper
- `super_admin` promotion is manual-only (removed from `UpdateStaffRoleSchema`)

## Infrastructure

- CORS: strict allowlist (`nexus-commerce*.vercel.app` and `*-aimal-khan.vercel.app` preview URLs only, no `.vercel.app` wildcard)
- Rate limiting: distributed (Redis-backed) with per-endpoint limits
  - `/auth/login`, `/auth/passkey`, `/auth/google`: 20/15m
  - `/auth/register`, `/admin/staff/invite`: 10/hr
  - `/auth/demo`: 20/hr
  - `/auth/refresh`: 60/15m
  - Global: 5000/15m
- Timing-safe `CRON_SECRET` comparison (`crypto.timingSafeEqual`)
- Required env secrets (`JWT_SECRET`, `REFRESH_SECRET`, `COOKIE_SECRET`, `CRON_SECRET` min 32 chars, `MASTER_OWNER_EMAIL`) with no insecure defaults
- Error responses are generic (no enumeration leak on passkey auth endpoints)
- `optionalAuth` consolidated in `authMiddleware.js` and accepts signed cookies or Bearer header only (no unsigned cookie fallback)

## Known Trade-offs

- **Demo accounts** (`/auth/demo`): intentional portfolio feature, gated by `ENABLE_DEMO_MODE` env var (`404` in production when unset/`false`). Rate-limited to 20/hr. Restricted to `customer` / `support_agent` / `merchant_admin` demo personas.
- **Mock payment gateway**: Stripe verification skipped only when `STRIPE_SECRET_KEY` is the placeholder. Real key → mandatory `stripe.paymentIntents.retrieve` verification. Both payment confirmation endpoints (`confirm-stripe` and `authorize-wallet`) enforce order ownership.
- **Email verification (Item 20)**: required for logged-in checkout (`403 EMAIL_NOT_VERIFIED` on `POST /orders` and `POST /checkout/hold`). Guest checkout remains available. Demo accounts, Google OAuth, and master owner are pre-verified.
- **Refresh grace window (Item 21)**: 2s buffer for concurrent tabs. Reducing breaks legitimate multi-tab flows. Accepted tokens are logged for visibility.
- **Password reset token in URL (Item 26)**: standard industry practice. Mitigated by 15-min TTL + single-use + full session revocation on use.
- **`getMe` returns addresses (Item 27)**: own-profile fetch, not a leak. Can add `?fields=basic` later if payload size matters.
- **CSRF beyond CORS (Item 19)**: strict CORS allowlist makes cross-origin credentialed POSTs impossible; additional CSRF tokens are redundant.
- **Synchronous auth emails (Item 18)**: Vercel Hobby cannot run minute-level crons, so verification and password-reset emails are sent inline inside `try/catch`. Non-auth jobs (order receipts, support tickets) still use `enqueueJob` and will not drain automatically on Hobby.
- **Atlas region (Item 30)**: may not match Vercel function region; reconnect latency may be higher as a result. Documented, not blocked.

## Support Endpoints (hygiene note)

- `apps/nexus-commerce/backend/src/utils/sanitize.js` uses regex-based HTML stripping for support chat/ticket inputs (`chat.controller.js`, `ticket.controller.js`). Not part of the auth path. Consider replacing with `sanitize-html` when those endpoints are touched.

## Report Security Issues

Open a private GitHub security advisory or email aimal175rx@gmail.com.
