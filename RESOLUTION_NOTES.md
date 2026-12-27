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

- **deletePasskey bug fix**: Added `.select("+password")` and `hasGoogle = Boolean(user.googleId)` to the last-auth-method guard in `passkey.controller.js` so password and Google-only users can remove their last passkey.
- **Item 30**: Atlas region check deferred to manual dashboard verification. Documented in `SECURITY.md` under Known Trade-offs.
- **Item 31**: Refactored `api/index.js` to await only `ensureConnected()` and fire-and-forget `ensureEmailInit()`. Verified `wsBroadcaster.js` does not initialize Redis PubSub at module import time.
- **Item 32**: Verified `/api/v1/health` exists in `router.js`. Sub-daily cron (`*/5 * * * *`) not added to `vercel.json` due to Vercel Hobby tier limit (max 2 crons, once daily). Daily `/api/v1/cron/reconcile` cron remains active.
- **Item 33**: Duplicate fetches resolved/verified-N/A (no parallel `useQueries` pattern found in `ProductGrid.jsx`).
- **Item 34**: Verified-N/A per Phase 0 — backend `getProductBySlug` already handles both ObjectIds and slugs.
- **Item 35**: Added `POST /api/v1/products/batch` (`getProductsBatch`) and `productApi.getProductsBatch(ids)`. `ProductGrid.jsx` already receives `products` as a prop rather than fetching per-ID in parallel, so no `ProductGrid.jsx` change was needed.
- **Item 37**: 8051ms outlier — monitored, not reproducible, no action.
- **Item 39**: Verified-N/A per Phase 0 — `maxDuration: 300` is valid on Vercel Hobby with Fluid Compute.

## Deferred / Follow-up Items

- **Item 45** (staff invite email flow): deferred — needs `InvitationToken` model.
- **Item 46** (passkey removal endpoint): RESOLVED in Phase 4 (bug fixed in Phase 5).
- **Item 47** (`formatUserResponse` `includePasskeys`): RESOLVED in Phase 4.
- **Item 48** (Vercel cron drain queue): RESOLVED in Phase 1 via synchronous auth email sends (Hobby tier cannot run minute-level crons).

## Phase 6 — Performance Follow-up

- **New Item A (SSE stream timeout)**: Added `MAX_DURATION = 60000` timer inside `initSSEStream` (`stream.controller.js`) calling `cleanup()` (clears timers, unsubscribes, ends response) at 60s instead of holding connections for 300s (~5× memory reduction). EventSource auto-reconnects with `retry: 500`.
- **New Item B (Duplicate product fetches)**: Identified `StockTicker.jsx` as the source of parallel `GET /products/:id` calls on catalog load. Added a 50ms module-level batcher calling `productApi.getProductsBatch(ids)` (endpoint from Phase 5 Item 35) so concurrent tickers coalesce into 1 `POST /api/v1/products/batch` request.
- **New Item C (Admin polling duplication)**: Consolidated `AdminDashboardPage.jsx`, `useAdminOrderStream.js`, and `OrderFulfillmentPage.jsx` onto the shared `queryKeys.admin.orders({})` cache key with `staleTime: 4000` and `refetchInterval: 5000` (1 poll instead of 3). Increased `/admin/analytics` `refetchInterval` in `AdminDashboardPage.jsx` from `5000ms` to `30000ms`.
- **New Item D (Non-blocking order receipt dispatch)**: Wrapped `enqueueJob(JOB_TYPES.SEND_ORDER_RECEIPT, order)` in `waitUntil(...)` from `@vercel/functions` (`order.controller.js`) with `.catch()` logging so `POST /orders` returns immediately while Vercel keeps the function alive until the promise settles.

## Phase 7 — Frontend Auth-Boundary Query Cache Hydration

- **Root cause (3 compounding issues)**:
  1. Backend login/register/OAuth/passkey/demo/reset responses return `formatUserResponse(user)` without `addresses` or `passkeys`; frontend wrote that partial user into `queryKeys.auth.me()` (`staleTime: 5m`, `refetchOnMount: false`), so `getMe()` never ran until refresh.
  2. Login/register/Google/demo/reset mutations did not call `queryClient.invalidateQueries()`; `logout` did not call `queryClient.clear()`; `client.js` refresh-fail only broadcast to other tabs without clearing the current tab's cache.
  3. `AccountPage` orders/addresses queries lacked `enabled: Boolean(userId)` (and used `initialData: user?.addresses || []`, caching empty arrays as fresh), and `CheckoutPage` only read `user.addresses[0]` on initial mount.
- **Patterns 1–5 applied**:
  - `LoginForm.jsx`, `RegisterForm.jsx`, `GoogleLoginBtn.jsx`, `ResetPasswordForm.jsx`, `useAuth.js` (`demoLoginMutation`), `usePasskey.js` (`authenticatePasskey`): call `queryClient.invalidateQueries()` after `setQueryData(queryKeys.auth.me(), ...)`. `registerPasskey` remains scoped to `queryKeys.auth.all`.
  - `useAuth.js` (`logoutMutation`): calls `queryClient.clear()` + `setQueryData(queryKeys.auth.me(), null)` in both `onSuccess` and `onError`.
  - `client.js`: calls `queryClient.clear()` before `AuthManager.notifySessionTerminated()` on refresh failure (no `invalidateQueries()` call to avoid `/auth/me` loop).
  - `AuthManager.js`: BroadcastChannel `onmessage` calls `queryClient.invalidateQueries()` on `AUTH_LOGIN`/`AUTH_REFRESHED` and `queryClient.clear()` on `AUTH_LOGOUT`. Direct import of `queryClient` has no circular dependency.
  - `AccountPage.jsx`: added `enabled: Boolean(userId)` to orders and addresses queries; replaced `initialData` with `placeholderData`.
  - `OrderTrackingPage.jsx`: added `enabled: Boolean(orderId)`.
  - `CheckoutPage.jsx`: added safe `useEffect` selecting `isDefault` address (fallback `[0]`) and populating only empty fields without overwriting guest input.
- **Test scenarios**: All 12 scenarios pending post-deploy verification.

## Phase 8 — Fix MongoDB Atlas Connection Exhaustion (492/500 on M0)

- **Driver version check**: `mongoose@9.11.4` (bundled with `mongodb@7.7.0`, above required `>= 6.18.0`); `@vercel/functions@4.0.8`. No bump needed. (Hoisted at monorepo root; `npm.cmd ls --prefix apps/nexus-commerce/backend` showed empty.)
- **Root cause**: Serverless connection leak under Vercel Fluid Compute. Suspended instances pause JS timers, so `maxIdleTimeMS` never fires and each suspended instance holds its pool (`minPoolSize: 1`, up to `maxPoolSize: 10`) until Vercel recycles the instance.
- **`attachDatabasePool` added**: Attached `conn.connection.getClient()` via `attachDatabasePool(client)` from `@vercel/functions` in `apps/nexus-commerce/backend/api/index.js` and (guarded by `IS_SERVERLESS`) in `apps/nexus-commerce/backend/src/config/db.js`.
- **Pool tuning (both `api/index.js` and `src/config/db.js`)**:
  - `maxPoolSize`: `10` → `3`
  - `minPoolSize`: `1` → `0`
  - `maxIdleTimeMS`: `60000` → `5000`
  - `socketTimeoutMS`: `45000` → `30000`
  - `bufferCommands: false` (always enabled in both files to fail fast)
  - `serverSelectionTimeoutMS: 5000` (unchanged)
- **Verification**: `git grep` confirmed `attachDatabasePool`, `minPoolSize: 0`, and `maxPoolSize: 3` in both files; `node --check` passed. Post-deploy Atlas Metrics → Connections dropped from **492/500 (98%)** to **66/500 (13.2%)** within minutes of deploying (`1df5090`).
