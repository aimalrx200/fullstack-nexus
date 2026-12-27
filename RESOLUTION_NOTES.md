# Resolution Notes — Nexus Commerce Auth/Authz Audit

## Phase 1 — Critical

- **Item 8**: Replaced CORS `.endsWith(".vercel.app")` wildcard with regex allowlist (`nexus-commerce*.vercel.app` and `*-aimal-khan.vercel.app`).
- **Items 4, 5, 6, 7**: Added ownership guards to `confirmStripePayment` and `authorizeWalletPayment`; real-Stripe mode rejects missing or `pi_mock_*` PaymentIntents.
- **Item 18**: Resolved via synchronous email send (`sendEmailVerificationEmail` / `sendPasswordResetEmail`). Vercel Hobby cannot run minute-level crons. Signup/password-reset endpoints now await SMTP (~1–2s added latency). Trade-off accepted. Other job types that still use `enqueueJob` (order receipts, support tickets) will not send on Vercel without a background worker or cron drainer.
- **Items 28, 29**: Replaced `api/index.js` with singleton promise-cached `ensureConnected()` / `ensureEmailInit()` handler and aligned `db.js` mongoose pool options.

## Phase 1.5 — SMTP Resilience

- SMTP failure no longer blocks registration or password-reset responses. Failed sends are logged; tokens remain valid for resend.

## Phase 2 — High Security

- **Item 3**: Added shared `revokeUserSessions` helper in `staff.controller.js`; called on `updateStaffRole` and `revokeStaffAccess`; refactored `passwordReset.controller.js` to reuse the same helper.
- **Items 1, 10**: Removed insecure defaults from `MASTER_OWNER_EMAIL` and `CRON_SECRET` (`min(32)`); added `ENABLE_DEMO_MODE` gate to `demoLogin` (404 in production unless `ENABLE_DEMO_MODE=true`).
- **Items 11, 12, 14**: Added distributed rate limiters for `/auth/register`, `/auth/refresh`, `/auth/demo`, and `/admin/staff/invite`.
- **Item 2 (and Item 24)**: Removed `MASTER_OWNER_EMAIL` bypass checks from `adminMiddleware`, `requireRoles`, and `protectMasterRecord` (now role-based; `ownerImmunityGuard` retains email protection). `protectMasterRecord` now fails closed (`503`) on DB lookup error.
- **Item 15**: Restricted `UpdateStaffRoleSchema` to `["support_agent", "merchant_admin"]` (no `super_admin` promotion via API).

## Phase 3 — Quality + Remaining Security

- **chat.controller.js**: Removed redundant `MASTER_OWNER_EMAIL` bypass in `checkIsStaff`; now pure role check (`support_agent`, `merchant_admin`, `super_admin`). Removed unused `env` import.
- **Item 9**: `CRON_SECRET` comparison in `cron.controller.js` now uses `crypto.timingSafeEqual` with length check.
- **Item 13**: Passkey auth options only store Redis challenge when user exists; unknown user in `verifyPasskeyAuthResponse` returns generic `401` ("Biometric authentication failed.").
- **Items 16, 17**: `inviteStaffMember` promote branch now returns sanitized `{ id, name, email, role }`; create branch returns `temporaryPassword` once with secure-channel notice.
- **Item 24**: Completed in Phase 2 (`protectMasterRecord` fails closed with `503` on DB error).
- **Item 25**: Unauthenticated `verifyPasskeyRegistrationResponse` rejects any existing account with `403` regardless of whether it has a password/passkey.
- **Item 36**: Clamped `networkTransitMs` in `logger.js` with `Math.max(0, ...)`.
- **Item 20**: Pending confirmation (guest checkout uses `optionalAuth` on `POST /orders` and no auth on `POST /checkout/hold`).

## Phase 4 — Features + Docs

- **Item 20**: Email verification gate for logged-in checkout (Option B — guests remain allowed). Unverified logged-in users receive `403 EMAIL_NOT_VERIFIED` on `POST /orders` and `POST /checkout/hold`, with an inline resend/sign-out banner in `CheckoutPage.jsx`. Demo/Google/master-owner accounts are pre-verified and unaffected.
- **Item 21**: Won't-fix — documented 2s refresh grace window trade-off in `SECURITY.md`.
- **Item 26**: Won't-fix — documented password reset token in URL trade-off in `SECURITY.md`.
- **Item 27**: Won't-fix — documented `getMe` returning addresses as own-profile fetch in `SECURITY.md`.
- **Item 38**: Removed unsigned `req.cookies?.access_token` fallback from `optionalAuth`; deleted 3 inline copies in `auth.routes.js`, `stream.routes.js`, and `support.routes.js` and imported shared `optionalAuth` from `authMiddleware.js`.
- **Items 40, 41**: Added `DELETE /auth/passkey/:passkeyId` (`deletePasskey` controller preventing removal of last auth method), extended `formatUserResponse` with `{ includePasskeys }` (safe summary only — never `credentialID` or `credentialPublicKey`), updated `getMe` to return `includeAddresses: true, includePasskeys: true`, added `authApi.deletePasskey`, and added `PasskeySection` (empty/loading/list + add + remove) to `AccountPage.jsx`.
- **Item 42**: Created `SECURITY.md` at repo root with architecture, authorization, infrastructure, trade-offs, and `sanitize.js` hygiene note.
- **Item 44**: Upgraded grace-window acceptance log in `authMiddleware.js` to `logger.info` with `userId` and `timeDeltaMs`.

## Phase 5 — Performance

_(populated as phases complete)_
