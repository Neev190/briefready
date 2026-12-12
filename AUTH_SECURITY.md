# BriefReady: AUTH_SECURITY.md

| | |
|---|---|
| **Product** | BriefReady |
| **Team** | Thehood (Suhrid Sinha, Abhay Singh, Tushar Sinha) |
| **Scope** | Post-MVP server phase only. The MVP (M1–M13) has no server, no accounts, no auth. |
| **Sources** | `PRD.md`, `ARCHITECTURE.md`, `DATABASE.md`, `API.md` |
| **Standard** | OWASP Authentication Cheat Sheet, OWASP JWT Cheat Sheet, OWASP Top 10 (2021) |

> **MVP note.** The current build processes everything in the browser and stores nothing.
> This document applies when the team moves to the server phase described in `DATABASE.md`
> (L-5 team workspace, V2-2 client-reply loop, V2-5 saved history). Do not implement
> anything here before that decision is made and the PRD is updated.

---

## Contents

1. [Authentication methods](#1-authentication-methods)
2. [Auth flows](#2-auth-flows)
3. [JWT design](#3-jwt-design)
4. [Roles and permissions matrix](#4-roles-and-permissions-matrix)
5. [Password hashing](#5-password-hashing)
6. [Rate limiting](#6-rate-limiting)
7. [CORS](#7-cors)
8. [CSRF protection](#8-csrf-protection)
9. [XSS protection](#9-xss-protection)
10. [Input validation and sanitisation](#10-input-validation-and-sanitisation)
11. [Secrets management](#11-secrets-management)
12. [Pre-launch security checklist](#12-pre-launch-security-checklist)

---

## 1. Authentication methods

### Supported in v1 server phase

| Method | When to use | Why chosen |
|---|---|---|
| **Email + password** | Primary signup and login for all users | Familiar to solo freelancers; no dependency on a third-party OAuth provider. |
| **Magic link (passwordless)** | Alternative to password; sent via email | Removes password management for users who prefer it; low friction for new signups. |
| **OAuth 2.0 (Google)** | Optional at signup and login | Reduces friction for users who already have Google accounts; avoids storing passwords for them. |

### Not supported in v1

| Method | Reason |
|---|---|
| SMS OTP | Adds telephony cost and complexity; magic link covers the same low-friction goal. |
| SAML / enterprise SSO | Needed only for L-5 enterprise workspace; defer until that tier is confirmed. |
| API keys | Not needed in v1; consider for a future public API tier. |

### Method selection rule

A user may have **one** primary method per account: password, magic link, or OAuth. If a Google OAuth user later wants a password, they add it through a password-set flow (not the signup flow) using their verified email as the identity anchor.

---

## 2. Auth flows

### 2.1 Signup — email + password

```
Client                          Server                       Database
  |                               |                              |
  |  POST /v1/users               |                              |
  |  { email, display_name,       |                              |
  |    password }                 |                              |
  |------------------------------>|                              |
  |                               | Validate email format        |
  |                               | Validate password length ≥ 10|
  |                               | Check email not taken ------->|
  |                               |<-----------------------------|
  |                               | Hash password (bcrypt, 12)   |
  |                               | INSERT users row ------------>|
  |                               |<-- user.id ------------------|
  |                               | Send verification email      |
  |<-- 201 { id, email,           |                              |
  |    display_name, created_at } |                              |
```

**Rules:**
- Respond `201` immediately after inserting the row. Do not block on email delivery.
- Use the **same** `409 email_taken` response whether the email is active or soft-deleted, to prevent account enumeration.
- Never return or log the submitted password at any point.
- Email verification is required before the account can create workspaces (soft gate: `users.email_verified_at IS NULL` → 403 on workspace creation).

### 2.2 Login — email + password

```
Client                          Server
  |                               |
  |  POST /v1/auth/token          |
  |  { email, password }          |
  |------------------------------>|
  |                               | Look up user by email
  |                               | If not found → constant-time delay, then 401
  |                               | bcrypt.compare(password, hash)
  |                               | If mismatch → 401 (same message as not found)
  |                               | Sign access JWT (RS256, 1 h)
  |                               | Sign refresh JWT (RS256, 30 d)
  |<-- 200 { access_token,        |
  |    token_type, expires_in,    |
  |    user }                     |
  |    Set-Cookie: briefready_refresh (HTTP-only, Secure, SameSite=Strict)
```

**Rules:**
- Always run `bcrypt.compare` even when the user is not found (use a dummy hash), to prevent timing attacks that reveal which emails are registered.
- Return `401 invalid_credentials` for both "email not found" and "wrong password" — same message, same response time. (See `API.md §3`.)
- Issue both tokens on success. The access token goes in the response body; the refresh token goes in an `HTTP-only` cookie only — never in the response body.

### 2.3 Magic link

```
Client                          Server                       Email provider
  |                               |                              |
  |  POST /v1/auth/magic-link     |                              |
  |  { email }                    |                              |
  |------------------------------>|                              |
  |                               | Look up or create user       |
  |                               | Generate 32-byte random token|
  |                               | Hash token (SHA-256), store  |
  |                               | with 15 min expiry           |
  |                               | Send link: /auth/verify?     |
  |                               | token=<raw>&email=<email> -->|
  |<-- 200 { message:             |                              |
  |   "Check your email" }        |
  |                               |
  |  GET /v1/auth/verify?token=...&email=...
  |------------------------------>|
  |                               | Hash incoming token, compare
  |                               | to stored hash
  |                               | Check expiry
  |                               | Invalidate token (single-use)
  |                               | Sign access + refresh JWTs
  |<-- 200 { access_token... }    |
  |    Set-Cookie: briefready_refresh
```

**Rules:**
- Always return `200 { message: "Check your email" }` whether or not the email exists, to prevent user enumeration.
- Store only the **hash** (SHA-256) of the token; never the raw token.
- Tokens are single-use: invalidate immediately on first use.
- 15-minute expiry. After expiry, the row is deleted or marked expired.
- Rate-limit to 5 magic link requests per email per hour to prevent email flooding.

### 2.4 OAuth 2.0 (Google) — authorisation code with PKCE

```
Client                     Server                   Google
  |                           |                        |
  | Click "Sign in with Google"
  | Generate code_verifier     |                        |
  | code_challenge = S256(v)   |                        |
  |-------------------------->|                        |
  |                           | Build Google OAuth URL |
  |<-- redirect to Google ----|                        |
  |                                                    |
  |-- user approves scope ---------------------------->|
  |<-- redirect to /auth/callback?code=...&state=... --|
  |                           |                        |
  |  GET /v1/auth/callback    |                        |
  |-------------------------->|                        |
  |                           | Verify state (CSRF)    |
  |                           | Exchange code + verifier for tokens
  |                           |----------------------->|
  |                           |<-- id_token, access_token
  |                           | Verify id_token sig    |
  |                           | Extract email, sub     |
  |                           | Upsert user row        |
  |                           | Sign BriefReady JWTs   |
  |<-- 200 { access_token }   |                        |
  |    Set-Cookie: refresh    |                        |
```

**Rules:**
- Use PKCE (`code_challenge_method=S256`) even though the callback is server-side — it prevents code injection if the redirect is intercepted.
- Validate the `state` parameter (a session-bound random value) on the callback to prevent CSRF during OAuth.
- Verify the Google `id_token` signature against Google's JWKS endpoint before trusting any claim.
- Never request more Google scopes than `openid email profile` — the minimum needed.
- Do not store the Google access token; it is only used to fetch profile data at signup.

### 2.5 Password reset

```
Client                          Server                       Email provider
  |                               |                              |
  |  POST /v1/auth/password-reset |                              |
  |  { email }                    |                              |
  |------------------------------>|                              |
  |                               | Generate 32-byte token       |
  |                               | Hash it, store with 1 h expiry
  |                               | Send reset link ------------>|
  |<-- 200 { message: "Check your email" }
  |
  |  POST /v1/auth/password-reset/confirm
  |  { token, email, new_password }
  |------------------------------>|
  |                               | Hash token, compare to stored
  |                               | Check expiry, single-use
  |                               | Validate new_password ≥ 10 chars
  |                               | Revoke all existing refresh tokens
  |                               | bcrypt.hash(new_password, 12)
  |                               | UPDATE users.password_hash
  |<-- 200 { message: "Password updated" }
```

**Rules:**
- Always return `200` for the request step, whether or not the email is registered.
- Revoke **all** active refresh tokens on password change — force re-login everywhere.
- Confirm the email in the token request matches the stored reset record to prevent token substitution attacks.

### 2.6 Logout

```
Client                          Server
  |                               |
  |  POST /v1/auth/logout         |
  |  Authorization: Bearer <jwt>  |
  |  Cookie: briefready_refresh   |
  |------------------------------>|
  |                               | Extract refresh token jti from cookie
  |                               | Add jti to revocation store (TTL = token expiry)
  |                               | Clear briefready_refresh cookie
  |<-- 204 (no body)              |
```

**Rules:**
- Access tokens cannot be revoked (stateless); they expire in 1 hour. Logout only revokes the refresh token.
- Keep a revocation store (Redis or a small `revoked_tokens` table with a TTL index) to prevent a stolen refresh token from being used after logout.
- Clear the cookie with `Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Strict`.

---

## 3. JWT design

### 3.1 Algorithm

| Property | Value | Reason |
|---|---|---|
| Algorithm | **RS256** (RSA-PKCS1v1.5, SHA-256) | Asymmetric — the private key signs, the public key verifies; rotating the key pair does not require server restarts if the public JWKS endpoint is used. |
| Key size | **2048-bit RSA minimum** | Below 2048 bits is deprecated by NIST. |
| Alternative | **ES256** (ECDSA P-256) preferred for new deployments | Smaller tokens (96-byte signature vs 256-byte), same security level, faster verification. |

**Never use HS256 in production** — a shared secret means any service that can verify tokens can also forge them.

### 3.2 Access token

```json
{
  "iss": "https://api.briefready.app",
  "sub": "00000000-0000-0000-0000-000000000001",
  "aud": "https://api.briefready.app",
  "iat": 1718001600,
  "exp": 1718005200,
  "jti": "tok_01hx9z3k4m5n6p7q8r",
  "email": "asha@example.com",
  "display_name": "Asha"
}
```

| Claim | Value | Reason |
|---|---|---|
| `iss` | API base URL | Prevents tokens issued by other services from being accepted. |
| `sub` | `users.id` (UUID) | The only stable, opaque user identifier — never use email as `sub`. |
| `aud` | API base URL | Prevents tokens intended for another audience from being accepted. |
| `exp` | `iat + 3600` (1 hour) | Short enough to limit damage from a stolen token; long enough to avoid constant refreshes. |
| `jti` | Unique token ID | Required for revocation; include in logs alongside `request_id`. |
| `email`, `display_name` | From `users` row | Avoids a database lookup on every request for display-only data. |

**Do not include in the token:** password hash, internal role names, workspace memberships, or any data that changes frequently (fetch those from the database instead).

### 3.3 Refresh token

```json
{
  "iss": "https://api.briefready.app",
  "sub": "00000000-0000-0000-0000-000000000001",
  "aud": "https://api.briefready.app/v1/auth/refresh",
  "iat": 1718001600,
  "exp": 1720593600,
  "jti": "ref_01hx9z3k4m5n6p7q8r",
  "typ": "refresh"
}
```

| Property | Value | Reason |
|---|---|---|
| Expiry | **30 days** | Long enough for persistent sessions; short enough to limit blast radius from a stolen cookie. |
| Storage | **HTTP-only, `Secure`, `SameSite=Strict` cookie** | Inaccessible to JavaScript; not sent on cross-site requests. |
| Audience | Restricted to the `/auth/refresh` endpoint | Prevents a refresh token from being accepted as an access token. |
| Rotation | **Rotated on every use** | Detecting a reused refresh token (refresh token rotation) allows the server to invalidate the entire session on theft. |

### 3.4 Token storage on the client

| Token | Storage | Reason |
|---|---|---|
| Access token | **In-memory only** (JavaScript variable, not `localStorage`) | Cannot be stolen by XSS if never written to storage. Lost on page refresh; the client requests a new one using the refresh cookie. |
| Refresh token | **HTTP-only cookie** | Never accessible to JavaScript; sent automatically by the browser on requests to the same origin. |

**Never store tokens in `localStorage` or `sessionStorage`** — both are accessible to any JavaScript on the page.

### 3.5 Refresh token rotation

```
1. Client sends refresh cookie to POST /v1/auth/refresh
2. Server verifies token: signature, expiry, aud, jti not in revocation store
3. Server issues new access token + new refresh token (new jti)
4. Server adds old jti to revocation store (TTL = old token's remaining TTL)
5. Server clears old cookie, sets new cookie
6. If the old jti is already in the revocation store → reuse detected:
   revoke ALL refresh tokens for this user (invalidate entire session family)
   return 401
```

Refresh token rotation means a stolen token can only be used once before the legitimate user's next refresh detects the theft and locks the session.

### 3.6 Key rotation

- Store the signing key pair in the host's secret store (not in code or environment variables checked into version control).
- Publish the public key at `GET /.well-known/jwks.json` with a `kid` (key ID) claim.
- Include `kid` in every JWT header.
- When rotating keys: add the new key to the JWKS endpoint **before** using it to sign new tokens. Keep the old key in the JWKS for the duration of the longest valid token (30 days for refresh tokens).
- Remove the old key from JWKS only after all tokens signed with it have expired.

---

## 4. Roles and permissions matrix

Roles are workspace-scoped and stored in `workspace_members.role` (`owner` | `editor` | `viewer`). There is no global role in v1. See `DATABASE.md §6` for the RLS implementation.

### 4.1 Workspace-level actions

| Action | Owner | Editor | Viewer | Unauthenticated |
|---|---|---|---|---|
| Read workspace details | ✓ | ✓ | ✓ | — |
| Rename workspace | ✓ | — | — | — |
| Delete workspace (soft) | ✓ | — | — | — |
| Invite member | ✓ | — | — | — |
| Change member role | ✓ | — | — | — |
| Remove member | ✓ | — | — | — |
| Leave workspace | ✓ | ✓ | ✓ | — |

**Last-owner rule:** an owner cannot leave or be removed if they are the only owner. The API returns `409 last_owner`. (See `API.md §3`.)

### 4.2 Review-level actions

| Action | Owner | Editor | Viewer | Non-member |
|---|---|---|---|---|
| List reviews in workspace | ✓ | ✓ | ✓ | — |
| Read review and all its content | ✓ | ✓ | ✓ | — |
| Create review | ✓ | ✓ | — | — |
| Run analysis (add message) | ✓ | ✓ | — | — |
| Edit brief / checklist / questions draft | ✓ | ✓ | — | — |
| Soft-delete review | ✓ | ✓ | — | — |
| Restore soft-deleted review | ✓ | ✓ | — | — |
| Hard-delete review | ✓ | — | — | — |

### 4.3 Reference data

| Action | Any authenticated user | Unauthenticated |
|---|---|---|
| Read `GET /v1/ref/*` (project types, decision types) | ✓ | ✓ (rate-limited by IP) |
| Modify reference data | — (server admin only) | — |

### 4.4 Enforcement layers

| Layer | What it enforces |
|---|---|
| JWT validation middleware | Token is signed, not expired, correct `iss` and `aud` |
| Route-level auth check | Endpoint requires a valid JWT |
| Workspace membership check (application layer) | User is a member with the required role |
| Row-level security (PostgreSQL) | Database refuses reads/writes that RLS policy blocks |

Both the application layer and RLS must pass. RLS is the last line — it prevents a bug in application code from leaking data to the wrong user.

---

## 5. Password hashing

### Algorithm: bcrypt

| Property | Value | Reason |
|---|---|---|
| Algorithm | **bcrypt** | Intentionally slow; built-in salt; widely audited. |
| Work factor (cost) | **12** | ~250 ms on a modern server; acceptable for login; meaningfully slow for offline attacks. Increase to 13 or 14 as hardware improves. |
| Salt | Auto-generated per password by the bcrypt library | Never reuse salts; never store a salt separately. |
| Maximum input length | **72 bytes** (bcrypt limit) | Pre-hash with SHA-512 if accepting passwords longer than 72 bytes, or enforce a 72-byte cap with a clear error message. |

### Why not Argon2?

Argon2id is the OWASP first recommendation for new systems. Use it if the deployment environment (Node.js runtime) has a stable `argon2` binding. bcrypt is acceptable and battle-tested; the choice does not need to change mid-project. If Argon2id is chosen: `m=65536, t=3, p=4`.

### Rules

- **Never store a plain-text password.** The hash is the only password-related value that ever touches the database.
- **Never log passwords.** Request bodies containing `password` fields must be redacted before logging.
- **Never compare passwords with `==`.** Use the constant-time comparison built into the bcrypt library.
- Hash at the **application layer**, not the database. The database stores only the hash.
- Trigger a re-hash on next login if the stored cost factor is below the current minimum (this handles future cost-factor increases without forced password resets).

---

## 6. Rate limiting

Rate limiting is applied at the server edge (reverse proxy or middleware), not inside the application logic.

### Limits by endpoint group

| Endpoint group | Limit | Window | Key | Reason |
|---|---|---|---|---|
| `POST /v1/auth/token` (login) | **10 requests** | 1 minute | Per IP | Prevents brute-force password attacks |
| `POST /v1/auth/magic-link` | **5 requests** | 1 hour | Per email, then per IP | Prevents email flooding |
| `POST /v1/auth/refresh` | **60 requests** | 1 minute | Per user ID | Prevents refresh token farming |
| `POST /v1/auth/password-reset` | **5 requests** | 1 hour | Per email, then per IP | Prevents reset-link flooding |
| `POST /v1/users` (signup) | **20 requests** | 1 hour | Per IP | Prevents bulk account creation |
| `POST /v1/reviews/:id/messages` (run analysis) | **20 requests** | 1 minute | Per user ID | Prevents analysis abuse |
| All other authenticated endpoints | **300 requests** | 1 minute | Per user ID | General API abuse prevention |
| `GET /v1/ref/*` (unauthenticated) | **60 requests** | 1 minute | Per IP | Cache-first; limit only as a backstop |

### Response headers (all rate-limited endpoints)

```
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 7
X-RateLimit-Reset: 1718001660
Retry-After: 47
```

### Rules

- Respond with `429 rate_limit_exceeded` and include `Retry-After`.
- Do not reveal internal counters or logic in error messages.
- Apply exponential backoff for the login endpoint: after 5 failures, add a 30-second delay; after 10, lock the IP for 15 minutes.
- Log rate-limit hits per IP and per user to detect coordinated attacks.
- Do not rate-limit by user ID before the token is verified — use IP for unauthenticated endpoints.

---

## 7. CORS

CORS is configured at the reverse proxy or in application middleware before any route handler.

### Configuration

```
Access-Control-Allow-Origin: https://briefready.app
Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS
Access-Control-Allow-Headers: Authorization, Content-Type, X-Request-Id
Access-Control-Allow-Credentials: true
Access-Control-Max-Age: 86400
```

| Setting | Value | Reason |
|---|---|---|
| `Allow-Origin` | Exact production domain only | Wildcard `*` would allow any site to make credentialed requests. |
| `Allow-Credentials: true` | Required | The refresh token cookie is sent as a credential on cross-origin requests to the API. |
| `Max-Age` | 86400 seconds | Reduces preflight requests; browsers cache the preflight result for 24 hours. |

### Rules

- In development, allow `http://localhost:5173` explicitly. Never let the development config reach production.
- Reject preflight requests whose `Origin` does not match the allowlist — return `403`, not `200` with no CORS headers.
- Never use `Access-Control-Allow-Origin: *` with `Access-Control-Allow-Credentials: true` — browsers block this combination, and correctly so.

---

## 8. CSRF protection

CSRF is a risk whenever the browser automatically sends credentials (cookies) to the server on cross-origin requests.

### Primary defence: `SameSite=Strict` on the refresh cookie

The `briefready_refresh` cookie is set with `SameSite=Strict`, which prevents it from being sent on any cross-site request initiated by another page. This eliminates the CSRF risk for all endpoints that only use the refresh cookie.

### Secondary defence: `Origin` and `Referer` header validation

For state-changing requests (`POST`, `PATCH`, `DELETE`) that use the refresh cookie:
- Validate that the `Origin` header matches `https://briefready.app`.
- If `Origin` is absent, validate the `Referer` header.
- If both are absent, reject the request (`403`) — same-origin requests always include one of these.

### Why no CSRF token?

The access token is **never sent in a cookie** — it is sent as a `Bearer` header by JavaScript. The browser does not send `Authorization` headers automatically. This means CSRF cannot steal the access token or use it without JavaScript, which an attacker-controlled page cannot read. The only cookie is the refresh token, and `SameSite=Strict` covers it.

### Rules

- Never accept `SameSite=None` for the refresh cookie unless cross-site usage of the refresh endpoint is a deliberate product decision.
- Double-check that the `SameSite` attribute is set at the server, not assumed from the browser default (the default has changed across browser versions).

---

## 9. XSS protection

### Primary defence: React's built-in escaping

The frontend renders all user-supplied content as React text nodes. React escapes HTML entities in text nodes automatically. `dangerouslySetInnerHTML` is banned in the ESLint config and will fail CI. This covers the main XSS surface.

### Secondary defences

| Measure | Implementation | Reason |
|---|---|---|
| Content Security Policy (CSP) | `Content-Security-Policy` response header | Restricts which scripts, styles and connections the page can make; limits damage if an XSS occurs. |
| `HttpOnly` on refresh cookie | Set in `Set-Cookie` | Prevents `document.cookie` from reading the refresh token even if XSS runs. |
| `X-Content-Type-Options: nosniff` | Response header | Prevents MIME-type sniffing, which can turn a served file into an executable script. |
| `X-Frame-Options: DENY` | Response header | Prevents the app from being embedded in a frame, blocking clickjacking. |
| Subresource Integrity (SRI) | Not needed | All scripts are self-hosted; no external CDN scripts are loaded. |

### Recommended CSP for production

```
Content-Security-Policy:
  default-src 'self';
  script-src  'self';
  style-src   'self' 'unsafe-inline';
  font-src    'self';
  img-src     'self' data:;
  connect-src 'self' https://api.briefready.app;
  frame-src   'none';
  object-src  'none';
  base-uri    'self';
  form-action 'self'
```

`'unsafe-inline'` for styles is required by CSS Modules in Vite's production build (style tags). If the team moves to external stylesheets, remove it.

### Rules

- Never embed user-supplied text as raw HTML in any server response.
- Sanitise any rich-text fields before storage and before display (the MVP has none, but future fields like `greeting_text` are plain text — keep them that way).
- Run automated XSS checks (OWASP ZAP or similar) against the deployed app before each major release.

---

## 10. Input validation and sanitisation

### Validation layers

Every input is validated at **three** layers. A failure at any layer stops processing.

| Layer | Tool | What it checks |
|---|---|---|
| API request schema | JSON Schema or Zod | Required fields, types, lengths, formats |
| Application logic | Manual checks | Business rules (e.g. role is a valid enum, date is in the future) |
| Database constraints | `CHECK`, `NOT NULL`, `UNIQUE`, foreign keys | Last line; enforced even if the application has a bug |

### Field-level rules

These rules apply at the API layer. All correspond to constraints in `DATABASE.md`.

| Field | Rule | Reason |
|---|---|---|
| `email` | RFC 5321 format; max 254 chars; normalise to lowercase before storage | Prevents mail-to-different-address attacks from capitalisation differences. |
| `password` | Min 10 chars; max 72 bytes (bcrypt limit) | OWASP minimum; cap prevents DoS from bcrypt's O(n) behaviour on long inputs. |
| `display_name` | 1–80 chars; strip leading/trailing whitespace | Matches `DATABASE.md` CHECK constraint; prevents blank-name accounts. |
| `title` (review) | 1–120 chars; strip whitespace | Same as DATABASE constraint. |
| `body` (message) | 1–50,000 chars | Same as DATABASE constraint; server rejects oversized payloads before analysis. |
| `greeting_text` | Max 500 chars | Prevents excessively long preambles in copied question lists. |
| `question_text`, `item_text` | 1–500 chars | Same as DATABASE constraints. |
| `workspace_id`, `review_id`, etc. | Valid UUID v4 format | Reject malformed IDs before hitting the database. |
| `role` | Enum: `owner`, `editor`, `viewer` | Reject unknown roles at the API layer. |
| `label` | Enum: `confirmed`, `unclear`, `missing` | Only the engine should write labels; validate on ingest of any external label. |

### Sanitisation rules

| Input | Action | Reason |
|---|---|---|
| All text fields | Reject null bytes (`\x00`) | PostgreSQL accepts them but many tools do not; they can break log parsers. |
| `email` | Normalise to lowercase | Prevents duplicate accounts from capitalisation. |
| `display_name`, `title`, `item_text`, `question_text` | Strip leading/trailing whitespace | Prevents invisible-whitespace accounts. |
| `body` (review message) | Store verbatim (no HTML stripping) | The engine works on raw text; stripping tags would corrupt offset calculations. |
| URL parameters (`workspace_id`, etc.) | Validate UUID format before use in SQL | Parameterised queries prevent injection; format validation prevents wasted DB round-trips. |

### Parameterised queries (SQL injection prevention)

**Always use parameterised queries or an ORM's query builder.** Never interpolate user input into SQL strings.

```typescript
// ✓ Correct
await db.query(
  'SELECT * FROM reviews WHERE workspace_id = $1 AND id = $2',
  [workspaceId, reviewId]
);

// ✗ Wrong — never do this
await db.query(
  `SELECT * FROM reviews WHERE workspace_id = '${workspaceId}'`
);
```

---

## 11. Secrets management

### What counts as a secret

| Item | Secret? | Storage |
|---|---|---|
| JWT signing private key | ✓ | Host secret store |
| JWT signing public key | ✗ | JWKS endpoint (public) |
| Database connection string (with password) | ✓ | Host secret store |
| OAuth client secret (Google) | ✓ | Host secret store |
| Email provider API key | ✓ | Host secret store |
| `VITE_*` environment variables | ✗ | `.env.example` documents them; real values in host config |
| `MAX_INPUT_CHARS`, `MIN_INPUT_CHARS` | ✗ | `src/config.ts` with safe defaults |

### Rules

- **Never commit a secret to version control.** The `.gitignore` excludes `.env` files; CI uses the host's secret store (Vercel / Netlify environment variables or GitHub Actions secrets).
- **Never put a secret in a `VITE_` variable.** Vite inlines `VITE_*` variables into the browser bundle; anyone can read them.
- **Never log a secret.** Add `password`, `token`, `secret`, `api_key` to the structured logger's redaction list.
- Rotate secrets on any suspected compromise. The JWT key pair can be rotated without downtime by adding the new key to the JWKS before switching to it (see §3.6).
- Use separate secret values per environment (development, staging, production). Never share a production secret with a development environment.

### Environment variable naming

| Variable | Environment | Example value |
|---|---|---|
| `JWT_PRIVATE_KEY_PATH` | Server | `/run/secrets/jwt_private.pem` |
| `JWT_PUBLIC_KEY_PATH` | Server | `/run/secrets/jwt_public.pem` |
| `DATABASE_URL` | Server | `postgres://app:...@host/db?sslmode=require` |
| `GOOGLE_CLIENT_ID` | Server | From Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Server | From Google Cloud Console |
| `EMAIL_API_KEY` | Server | From email provider dashboard |
| `COOKIE_SECRET` | Server | 32-byte random hex string |
| `ALLOWED_ORIGIN` | Server | `https://briefready.app` |

The `.env.example` file at the project root documents **all** required variables with placeholder values and a one-line comment per variable. Developers copy `.env.example` to `.env` and fill in development values. `.env` is in `.gitignore`.

---

## 12. Pre-launch security checklist

Work through this list before every production deployment that introduces or changes auth or server-side code.

### Authentication

- [ ] `POST /v1/auth/token` returns `401` with the same message and approximate response time for wrong password and unknown email.
- [ ] Magic link tokens are single-use and expire after 15 minutes.
- [ ] Password reset tokens are single-use and expire after 1 hour.
- [ ] All refresh tokens for a user are revoked when their password changes.
- [ ] OAuth `state` parameter is validated on the callback.
- [ ] Google `id_token` signature is verified against Google's JWKS before use.

### JWT

- [ ] Algorithm is RS256 or ES256. HS256 is not used.
- [ ] `iss`, `aud`, `exp`, `jti` are validated on every request.
- [ ] Access token is not stored in `localStorage` or `sessionStorage`.
- [ ] Refresh token is set as `HTTP-only`, `Secure`, `SameSite=Strict`.
- [ ] Refresh token rotation is active; reuse detection revokes the entire session family.
- [ ] The JWKS endpoint returns the current and previous public keys.

### Passwords

- [ ] Passwords are hashed with bcrypt (cost 12) or Argon2id before storage.
- [ ] No plain-text password exists in any log, response body, or database column.
- [ ] Password field is redacted in structured logs.

### Rate limiting

- [ ] Login endpoint: max 10 requests per minute per IP.
- [ ] Magic link endpoint: max 5 requests per hour per email.
- [ ] All endpoints return correct `X-RateLimit-*` headers.
- [ ] `429` responses include `Retry-After`.

### CORS and CSRF

- [ ] `Access-Control-Allow-Origin` lists only the production domain.
- [ ] No `*` wildcard with `Allow-Credentials: true`.
- [ ] `Origin` / `Referer` validation is active on state-changing endpoints.
- [ ] `SameSite=Strict` is set on the refresh cookie.

### Headers

- [ ] `Content-Security-Policy` header is set on every HTML response.
- [ ] `X-Content-Type-Options: nosniff` is set on every response.
- [ ] `X-Frame-Options: DENY` is set on every HTML response.
- [ ] `Strict-Transport-Security: max-age=63072000; includeSubDomains` is set.
- [ ] `Server` and `X-Powered-By` headers are removed (do not reveal stack).

### Input validation

- [ ] All text inputs are validated for length before the database is touched.
- [ ] All UUID parameters are validated as UUID v4 before use in SQL.
- [ ] Null bytes are rejected from all text inputs.
- [ ] All SQL queries use parameterised statements. No string interpolation into SQL.

### Secrets

- [ ] No secrets are committed to version control.
- [ ] No `VITE_` variable contains a secret.
- [ ] Production secrets differ from development secrets.
- [ ] Signing key pairs are stored in the host secret store, not in a file committed to the repository.

### Roles and data isolation

- [ ] Row-level security is enabled on all application tables (`009_security.sql` applied).
- [ ] API connects as the `briefready_app` role, not as the table owner or superuser.
- [ ] `app.user_id` is set per transaction after token verification.
- [ ] `GET /v1/users/me` returns only the authenticated user's own row.
- [ ] Workspace member lists are only readable by members of that workspace.

### Dependency and infrastructure

- [ ] `npm audit` returns no high or critical vulnerabilities.
- [ ] Node.js version is current LTS; PostgreSQL is 15 or later.
- [ ] Database connection requires SSL (`sslmode=require` or `verify-full`).
- [ ] Backups are enabled on the production database with a tested restore procedure.
- [ ] Logs do not contain request bodies, user text, or token values.
