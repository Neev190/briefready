# BriefReady: API.md

| | |
|---|---|
| **Product** | BriefReady |
| **Team** | Thehood (Suhrid Sinha, Abhay Singh, Tushar Sinha) |
| **Status** | v1.0 — proposal for the post-MVP server phase. Not part of the Round 2 build. |
| **Sources** | `PRD.md`, `ARCHITECTURE.md`, `DATABASE.md` |
| **Base URL** | `https://api.briefready.app` |

> **Scope note.** The MVP (PRD M1–M13) has no server and no API. This document describes the API for the post-MVP phase when server-side storage is introduced to support V2 features (V2-2 client-reply loop, V2-5 saved history) and Later features (L-5 team workspace, L-2 client form). Every endpoint maps to a table in `DATABASE.md` and a feature in `PRD.md`. Anything that does not map is flagged with **⚠️ No PRD mapping**.

---

## Contents

1. [Versioning](#1-versioning)
2. [Authentication](#2-authentication)
3. [Standard error format](#3-standard-error-format)
4. [Pagination, filtering and sorting](#4-pagination-filtering-and-sorting)
5. [Rate limits](#5-rate-limits)
6. [Auth — `/auth`](#6-auth-endpoints)
7. [Users — `/users`](#7-users)
8. [Workspaces — `/workspaces`](#8-workspaces)
9. [Workspace members — `/workspaces/:id/members`](#9-workspace-members)
10. [Reviews — `/workspaces/:id/reviews`](#10-reviews)
11. [Review messages — `/reviews/:id/messages`](#11-review-messages)
12. [Findings — `/reviews/:id/findings`](#12-findings)
13. [Contradictions — `/reviews/:id/contradictions`](#13-contradictions)
14. [Brief fields — `/reviews/:id/brief`](#14-brief-fields)
15. [Checklist items — `/reviews/:id/checklist`](#15-checklist-items)
16. [Questions — `/reviews/:id/questions`](#16-questions)
17. [Reference data — `/ref`](#17-reference-data)
18. [Endpoint–to–feature map](#18-endpoint-to-feature-map)

---

## 1. Versioning

### Rules

- The current version is **v1**. The version is a path prefix: `/v1/`.
- Full base path: `https://api.briefready.app/v1/`.
- When a breaking change is needed, the new version (`v2`) is introduced at a new path prefix. The old path remains live for **12 months** after the `Sunset` header is first sent.
- Non-breaking additions (new optional fields, new endpoints) are released on the existing version without a version bump.
- The response always includes an `API-Version` header with the version that served the request.

**Breaking changes** (require a new version):
- Removing or renaming a field
- Changing a field's type
- Changing HTTP method or URL structure
- Changing the meaning of a status code

**Non-breaking changes** (no version bump):
- Adding optional request fields
- Adding response fields
- Adding new endpoints
- Adding new error codes

### Sunset header

```
Sunset: Sat, 01 Jan 2028 00:00:00 GMT
Deprecation: true
Link: <https://api.briefready.app/v2/>; rel="successor-version"
```

---

## 2. Authentication

All endpoints except `GET /v1/ref/*` require a **JWT bearer token**.

Tokens are issued by `POST /v1/auth/token` and expire after **1 hour**. A refresh token (HTTP-only cookie, 30-day TTL) is issued alongside and consumed by `POST /v1/auth/refresh`.

The server sets `app.user_id` in each database transaction using the `sub` claim of the verified token, as described in `DATABASE.md` section 6. Browsers never connect to the database directly.

### Request header

```
Authorization: Bearer <jwt>
```

### Roles

Roles are scoped to a workspace and stored in `workspace_members.role`.

| Role | Abbrev. | Can read | Can create/edit | Can delete (soft) | Can manage workspace |
|---|---|---|---|---|---|
| `owner` | O | ✓ | ✓ | ✓ | ✓ |
| `editor` | E | ✓ | ✓ | ✓ | — |
| `viewer` | V | ✓ | — | — | — |
| *(authenticated, non-member)* | — | — | — | — | — |

The header column in each endpoint uses shorthand: **Auth: JWT + owner** means a valid JWT and `owner` role in the relevant workspace.

---

## 3. Standard error format

Every error response uses this JSON body, regardless of status code.

```json
{
  "error": {
    "code": "review_not_found",
    "message": "No review with that id exists in this workspace.",
    "status": 404,
    "request_id": "req_01hx9z3k4m5n6p7q8r",
    "details": []
  }
}
```

| Field | Type | Notes |
|---|---|---|
| `code` | string | Machine-readable, `snake_case`. See codes per endpoint below. |
| `message` | string | Human-readable. Never exposes internal implementation. |
| `status` | integer | Mirrors the HTTP status code. |
| `request_id` | string | Echoed in `X-Request-Id` response header. Use in support tickets. |
| `details` | array | Optional. For validation errors, one object per failing field. |

### Validation detail object

```json
{
  "field": "title",
  "code": "too_long",
  "message": "title must be 120 characters or fewer."
}
```

### Common error codes

| HTTP | Code | Meaning | Endpoints |
|---|---|---|---|
| 400 | `invalid_request` | Malformed JSON or missing required field | All |
| 400 | `validation_error` | One or more fields failed validation; see `details` | All |
| 401 | `unauthenticated` | Missing or expired token | All authenticated |
| 401 | `invalid_credentials` | Credentials supplied but wrong. Same HTTP status as `unauthenticated` to prevent user enumeration. | `POST /auth/token` only |
| 403 | `forbidden` | Valid token but insufficient role | All authenticated |
| 404 | `not_found` | Resource does not exist or is not visible to the caller | All |
| 409 | `conflict` | Unique constraint or state conflict (generic fallback) | All |
| 409 | `email_taken` | A user account already exists for that email | `POST /users` |
| 409 | `already_member` | The user is already a member of this workspace | `POST /workspaces/:id/members` |
| 409 | `last_owner` | The action would leave the workspace with no owner | `PATCH` and `DELETE /workspaces/:id/members/:uid` |
| 409 | `already_resolved` | The contradiction has already been resolved | `POST /contradictions/:id/resolve` |
| 413 | `body_too_large` | Request body exceeds limit | `POST /reviews/:id/messages` |
| 422 | `evidence_guard_failed` | Quote does not match the reviewed text (DATABASE.md trigger) | `POST /reviews/:id/messages` |
| 429 | `rate_limit_exceeded` | See section 5 | All |
| 500 | `internal_error` | Unexpected server error | All |
| 503 | `service_unavailable` | Temporary outage | All |

---

## 4. Pagination, filtering and sorting

### Cursor pagination (lists that grow: reviews, findings, messages)

```
GET /v1/workspaces/:workspace_id/reviews?limit=20&cursor=eyJpZCI6Ii4uLiJ9
```

| Parameter | Type | Default | Max | Notes |
|---|---|---|---|---|
| `limit` | integer | `20` | `100` | Items per page |
| `cursor` | string | — | — | Opaque base64 cursor from `pagination.next_cursor` |

Response envelope:

```json
{
  "data": [ ... ],
  "pagination": {
    "limit": 20,
    "next_cursor": "eyJpZCI6IjAw...",
    "has_more": true
  }
}
```

When `has_more` is `false`, `next_cursor` is `null`. Cursors are stable for 24 hours; after that the client must restart from the beginning.

### Offset pagination (small bounded sets: workspace members, brief fields, checklist items, questions)

```
GET /v1/reviews/:review_id/checklist?page=1&per_page=50
```

| Parameter | Type | Default | Max |
|---|---|---|---|
| `page` | integer | `1` | — |
| `per_page` | integer | `50` | `200` |

Response envelope:

```json
{
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "per_page": 50,
    "total": 143,
    "total_pages": 3
  }
}
```

### Filtering

Filter parameters are `snake_case` query strings. All are optional.

| Resource | Supported filters |
|---|---|
| reviews | `project_type_id`, `created_by`, `deleted=true` (owner only), `title` (prefix match) |
| findings | `label` (`confirmed`, `unclear`, `missing`), `category`, `flag`, `message_id` |
| questions | `priority`, `is_selected`, `decision_type_id` |
| checklist items | `status`, `is_done` |

### Sorting

```
GET /v1/workspaces/:workspace_id/reviews?sort=created_at&dir=desc
```

| Parameter | Values | Default |
|---|---|---|
| `sort` | field name (see per-endpoint notes) | `created_at` |
| `dir` | `asc`, `desc` | `desc` |

---

## 5. Rate limits

Limits are per authenticated user. Unauthenticated requests to `/v1/ref/*` are limited per IP.

| Tier | Limit | Window |
|---|---|---|
| Default (all endpoints) | 300 requests | 1 minute |
| `POST /v1/reviews/:id/messages` (run analysis) | 20 requests | 1 minute |
| `GET /v1/ref/*` (unauthenticated) | 60 requests | 1 minute |

When exceeded, the server returns `429` with these headers:

```
X-RateLimit-Limit: 300
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1718001600
Retry-After: 47
```

---

## 6. Auth endpoints

> **Tables**: none (auth tokens are not persisted in the application schema; use a dedicated auth service or `users` for identity).

---

### `POST /v1/auth/token`

**Purpose**: Exchange email + password for an access token and refresh token.
**Auth**: None
**PRD feature**: Prerequisite for L-5 team workspace.

#### Request

```
POST /v1/auth/token
Content-Type: application/json
```

```json
{
  "email": "asha@example.com",
  "password": "correct-horse-battery"
}
```

#### Success `200`

```json
{
  "access_token": "eyJhbGciOiJSUzI1NiJ9...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "user": {
    "id": "00000000-0000-0000-0000-000000000001",
    "email": "asha@example.com",
    "display_name": "Asha"
  }
}
```

The refresh token is set as an HTTP-only `SameSite=Strict` cookie named `briefready_refresh`.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Missing `email` or `password` |
| 401 | `invalid_credentials` | Email not found or password wrong (same message, by design) |
| 429 | `rate_limit_exceeded` | More than 10 attempts per minute per IP |

---

### `POST /v1/auth/refresh`

**Purpose**: Exchange refresh token cookie for a new access token.
**Auth**: Valid `briefready_refresh` cookie.

#### Request

```
POST /v1/auth/refresh
```

No body. The refresh token is read from the cookie.

#### Success `200`

```json
{
  "access_token": "eyJhbGciOiJSUzI1NiJ9...",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | Missing, expired or already-used refresh token |

---

### `POST /v1/auth/logout`

**Purpose**: Revoke the current refresh token.
**Auth**: JWT

#### Request

```
POST /v1/auth/logout
Authorization: Bearer <jwt>
```

No body.

#### Success `204`

No body. The `briefready_refresh` cookie is cleared.

---

## 7. Users

> **Table**: `users`

---

### `POST /v1/users`

**Purpose**: Register a new user account.
**Auth**: None
**PRD feature**: Prerequisite for L-5 team workspace.

#### Request

```
POST /v1/users
Content-Type: application/json
```

```json
{
  "email": "asha@example.com",
  "display_name": "Asha",
  "password": "correct-horse-battery"
}
```

| Field | Type | Required | Constraint |
|---|---|---|---|
| `email` | string | yes | RFC 5321, max 254 chars |
| `display_name` | string | yes | 1–80 chars, non-blank |
| `password` | string | yes | Min 10 chars |

#### Success `201`

```json
{
  "id": "00000000-0000-0000-0000-000000000001",
  "email": "asha@example.com",
  "display_name": "Asha",
  "created_at": "2026-12-10T09:00:00Z"
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Field constraint violated |
| 409 | `email_taken` | Account already exists for this email |

---

### `GET /v1/users/me`

**Purpose**: Return the authenticated user's own profile.
**Auth**: JWT

#### Request

```
GET /v1/users/me
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "id": "00000000-0000-0000-0000-000000000001",
  "email": "asha@example.com",
  "display_name": "Asha",
  "created_at": "2026-12-10T09:00:00Z",
  "updated_at": "2026-12-10T09:00:00Z"
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | Missing or expired token |

---

### `PATCH /v1/users/me`

**Purpose**: Update display name.
**Auth**: JWT
**PRD feature**: L-5 team workspace (profile management).

#### Request

```
PATCH /v1/users/me
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "display_name": "Asha K."
}
```

Only `display_name` is patchable. Email change is a separate auth flow not in scope here.

#### Success `200`

Returns the updated user object (same shape as `GET /v1/users/me`).

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | `display_name` blank or over 80 chars |
| 401 | `unauthenticated` | Missing or expired token |

---

### `DELETE /v1/users/me`

**Purpose**: Soft-delete (schedule erasure) the authenticated user's account.
**Auth**: JWT

Sets `users.deleted_at`. The row is anonymised within 30 days (see `DATABASE.md` section 1). The user is removed from all workspaces; workspaces where they were the sole owner are also soft-deleted.

#### Request

```
DELETE /v1/users/me
Authorization: Bearer <jwt>
```

#### Success `204`

No body.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | Missing or expired token |

---

## 8. Workspaces

> **Table**: `workspaces`, `workspace_members`
> **PRD feature**: L-5 team workspace

---

### `POST /v1/workspaces`

**Purpose**: Create a new workspace. The caller is automatically added as `owner`.
**Auth**: JWT
**DB note**: Calls `app.create_workspace()` SECURITY DEFINER function (DATABASE.md §10, 009_security.sql), which inserts both the workspace and the initial owner membership atomically.

#### Request

```
POST /v1/workspaces
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "name": "Demo studio"
}
```

#### Success `201`

```json
{
  "id": "00000000-0000-0000-0000-000000000010",
  "name": "Demo studio",
  "created_at": "2026-12-10T09:00:00Z",
  "updated_at": "2026-12-10T09:00:00Z",
  "role": "owner"
}
```

`role` reflects the caller's membership in the new workspace.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | `name` blank or over 80 chars |
| 401 | `unauthenticated` | Missing or expired token |

---

### `GET /v1/workspaces`

**Purpose**: List all workspaces the authenticated user is a member of.
**Auth**: JWT
**Pagination**: Offset. Default `per_page=50`.
**Sort**: `name asc` (default), `created_at desc`.

#### Request

```
GET /v1/workspaces?page=1&per_page=50&sort=name&dir=asc
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "data": [
    {
      "id": "00000000-0000-0000-0000-000000000010",
      "name": "Demo studio",
      "created_at": "2026-12-10T09:00:00Z",
      "updated_at": "2026-12-10T09:00:00Z",
      "role": "owner"
    }
  ],
  "pagination": { "page": 1, "per_page": 50, "total": 1, "total_pages": 1 }
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | Missing or expired token |

---

### `GET /v1/workspaces/:workspace_id`

**Purpose**: Return a single workspace.
**Auth**: JWT + any role in workspace

#### Request

```
GET /v1/workspaces/00000000-0000-0000-0000-000000000010
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "id": "00000000-0000-0000-0000-000000000010",
  "name": "Demo studio",
  "created_at": "2026-12-10T09:00:00Z",
  "updated_at": "2026-12-10T09:00:00Z",
  "role": "owner"
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Workspace deleted or does not exist |

---

### `PATCH /v1/workspaces/:workspace_id`

**Purpose**: Rename a workspace.
**Auth**: JWT + owner

#### Request

```
PATCH /v1/workspaces/00000000-0000-0000-0000-000000000010
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "name": "Asha's studio"
}
```

#### Success `200`

Returns the updated workspace object.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | `name` blank or over 80 chars |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not owner |
| 404 | `not_found` | — |

---

### `DELETE /v1/workspaces/:workspace_id`

**Purpose**: Soft-delete a workspace and all its reviews.
**Auth**: JWT + owner

Sets `workspaces.deleted_at`. Purged after 30 days by `app.purge_deleted()`.

#### Request

```
DELETE /v1/workspaces/00000000-0000-0000-0000-000000000010
Authorization: Bearer <jwt>
```

#### Success `204`

No body.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not owner |
| 404 | `not_found` | — |

---

## 9. Workspace members

> **Table**: `workspace_members`
> **PRD feature**: L-5 team workspace

---

### `GET /v1/workspaces/:workspace_id/members`

**Purpose**: List members of a workspace.
**Auth**: JWT + any role
**Pagination**: Offset.

#### Request

```
GET /v1/workspaces/00000000-0000-0000-0000-000000000010/members
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "data": [
    {
      "user_id": "00000000-0000-0000-0000-000000000001",
      "display_name": "Asha",
      "email": "asha@example.com",
      "role": "owner",
      "created_at": "2026-12-10T09:00:00Z"
    },
    {
      "user_id": "00000000-0000-0000-0000-000000000002",
      "display_name": "Rohan",
      "email": "rohan@example.com",
      "role": "viewer",
      "created_at": "2026-12-10T09:05:00Z"
    }
  ],
  "pagination": { "page": 1, "per_page": 50, "total": 2, "total_pages": 1 }
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Workspace not found |

---

### `POST /v1/workspaces/:workspace_id/members`

**Purpose**: Invite a user to the workspace by email.
**Auth**: JWT + owner

Looks up `users.email` (case-insensitive via the partial unique index). The invited user must already have an account. Sending invitation emails is out of scope for this API version.

#### Request

```
POST /v1/workspaces/00000000-0000-0000-0000-000000000010/members
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "email": "rohan@example.com",
  "role": "editor"
}
```

| Field | Type | Required | Constraint |
|---|---|---|---|
| `email` | string | yes | Must match an active user |
| `role` | string | yes | `owner`, `editor`, or `viewer` |

#### Success `201`

```json
{
  "workspace_id": "00000000-0000-0000-0000-000000000010",
  "user_id": "00000000-0000-0000-0000-000000000002",
  "display_name": "Rohan",
  "email": "rohan@example.com",
  "role": "editor",
  "created_at": "2026-12-10T09:05:00Z"
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Invalid role value |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not owner |
| 404 | `not_found` | No active user with that email |
| 409 | `already_member` | User is already a member |

---

### `PATCH /v1/workspaces/:workspace_id/members/:user_id`

**Purpose**: Change a member's role.
**Auth**: JWT + owner
**Constraint**: An owner cannot demote themselves if they are the only owner. The API enforces this before writing.

#### Request

```
PATCH /v1/workspaces/00000000-0000-0000-0000-000000000010/members/00000000-0000-0000-0000-000000000002
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "role": "viewer"
}
```

#### Success `200`

Returns the updated membership object (same shape as the `POST` response).

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Invalid role |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not owner |
| 404 | `not_found` | Member not found |
| 409 | `last_owner` | Demoting the last owner |

---

### `DELETE /v1/workspaces/:workspace_id/members/:user_id`

**Purpose**: Remove a member (soft-delete the membership row).
**Auth**: JWT + owner (or the member removing themselves)
**Constraint**: Cannot remove the last owner.

#### Request

```
DELETE /v1/workspaces/00000000-0000-0000-0000-000000000010/members/00000000-0000-0000-0000-000000000002
Authorization: Bearer <jwt>
```

#### Success `204`

No body.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not owner, and not removing self |
| 404 | `not_found` | — |
| 409 | `last_owner` | Cannot remove last owner |

---

## 10. Reviews

> **Table**: `reviews`, `review_drafts`
> **PRD features**: V2-5 saved history, V2-2 client-reply loop, L-5 team workspace

---

### `GET /v1/workspaces/:workspace_id/reviews`

**Purpose**: List reviews in a workspace, newest first.
**Auth**: JWT + any role
**Pagination**: Cursor. Default `limit=20`.
**Sort**: `created_at desc` (default), `updated_at desc`, `title asc`.
**Filters**: `project_type_id`, `created_by`, `title` (prefix), `deleted=true` (owner only).

#### Request

```
GET /v1/workspaces/00000000-0000-0000-0000-000000000010/reviews?limit=20
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "data": [
    {
      "id": "00000000-0000-0000-0000-000000000100",
      "workspace_id": "00000000-0000-0000-0000-000000000010",
      "created_by": {
        "id": "00000000-0000-0000-0000-000000000001",
        "display_name": "Asha"
      },
      "project_type": { "id": 2, "code": "website", "name": "Website" },
      "title": "Bakery website",
      "has_draft": true,
      "message_count": 1,
      "deleted_at": null,
      "created_at": "2026-12-10T09:10:00Z",
      "updated_at": "2026-12-10T09:12:00Z"
    }
  ],
  "pagination": { "limit": 20, "next_cursor": null, "has_more": false }
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Workspace not found |

---

### `POST /v1/workspaces/:workspace_id/reviews`

**Purpose**: Create a new review (empty shell before the first message is submitted).
**Auth**: JWT + owner or editor
**PRD feature**: V2-5 saved history — the review is the saved unit.

#### Request

```
POST /v1/workspaces/00000000-0000-0000-0000-000000000010/reviews
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "title": "Bakery website",
  "project_type_id": 2
}
```

| Field | Type | Required | Constraint |
|---|---|---|---|
| `title` | string | no | 1–120 chars; defaults to `"Untitled request"` |
| `project_type_id` | integer | yes | Must exist in `project_types` |

#### Success `201`

```json
{
  "id": "00000000-0000-0000-0000-000000000100",
  "workspace_id": "00000000-0000-0000-0000-000000000010",
  "created_by": {
    "id": "00000000-0000-0000-0000-000000000001",
    "display_name": "Asha"
  },
  "project_type": { "id": 2, "code": "website", "name": "Website" },
  "title": "Bakery website",
  "has_draft": false,
  "message_count": 0,
  "deleted_at": null,
  "created_at": "2026-12-10T09:10:00Z",
  "updated_at": "2026-12-10T09:10:00Z"
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Invalid `title` or unknown `project_type_id` |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |

---

### `GET /v1/reviews/:review_id`

**Purpose**: Return a single review with its draft metadata.
**Auth**: JWT + any role

#### Request

```
GET /v1/reviews/00000000-0000-0000-0000-000000000100
Authorization: Bearer <jwt>
```

#### Success `200`

Same shape as a single item in the list, plus the draft fields:

```json
{
  "id": "00000000-0000-0000-0000-000000000100",
  "workspace_id": "00000000-0000-0000-0000-000000000010",
  "created_by": { "id": "00000000-0000-0000-0000-000000000001", "display_name": "Asha" },
  "project_type": { "id": 2, "code": "website", "name": "Website" },
  "title": "Bakery website",
  "draft": {
    "greeting_text": "Hi, a few questions before I start:",
    "has_edits": false
  },
  "message_count": 1,
  "deleted_at": null,
  "created_at": "2026-12-10T09:10:00Z",
  "updated_at": "2026-12-10T09:12:00Z"
}
```

`draft` is `null` if no draft row exists yet.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Review deleted or not found |

---

### `PATCH /v1/reviews/:review_id`

**Purpose**: Update the review title, project type, or draft greeting.
**Auth**: JWT + owner or editor
**PRD feature**: M12 edit (generalised to saved reviews).

#### Request

```
PATCH /v1/reviews/00000000-0000-0000-0000-000000000100
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "title": "Bakery website v2",
  "draft": {
    "greeting_text": "Hi! Before I start, a few things to confirm:"
  }
}
```

All fields are optional. `draft` is upserted: created if absent, updated if present.

#### Success `200`

Returns the full review object (same shape as `GET /v1/reviews/:review_id`).

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Field constraint violated |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | — |

---

### `DELETE /v1/reviews/:review_id`

**Purpose**: Soft-delete a review.
**Auth**: JWT + owner or editor

Sets `reviews.deleted_at`. Purged after 30 days.

#### Request

```
DELETE /v1/reviews/00000000-0000-0000-0000-000000000100
Authorization: Bearer <jwt>
```

#### Success `204`

No body.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | — |

---

### `POST /v1/reviews/:review_id/restore`

**Purpose**: Restore a soft-deleted review.
**Auth**: JWT + owner
**PRD feature**: V2-5 saved history (undo delete).

#### Request

```
POST /v1/reviews/00000000-0000-0000-0000-000000000100/restore
Authorization: Bearer <jwt>
```

No body.

#### Success `200`

Returns the restored review object.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not owner |
| 404 | `not_found` | Review not found or already purged |

---

### `DELETE /v1/reviews/:review_id/hard`

**Purpose**: Immediately and permanently delete a review and all its content. Irreversible.
**Auth**: JWT + owner
**PRD note**: DATABASE.md section 6 permits hard-delete for owners only. Required for the user's privacy right.

#### Request

```
DELETE /v1/reviews/00000000-0000-0000-0000-000000000100/hard
Authorization: Bearer <jwt>
```

#### Success `204`

No body.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not owner |
| 404 | `not_found` | — |

---

## 11. Review messages

> **Table**: `review_messages`
> **PRD features**: M1–M13 (the original analysis), V2-2 client-reply loop

A review has a sequence of messages. `sequence_no = 1` is always `kind: "request"`. Subsequent messages are `kind: "client_reply"` (PRD V2-2). Submitting a message triggers the analysis engine and stores the resulting findings.

---

### `GET /v1/reviews/:review_id/messages`

**Purpose**: List all messages in a review in sequence order.
**Auth**: JWT + any role

#### Request

```
GET /v1/reviews/00000000-0000-0000-0000-000000000100/messages
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "data": [
    {
      "id": "00000000-0000-0000-0000-000000000200",
      "review_id": "00000000-0000-0000-0000-000000000100",
      "sequence_no": 1,
      "kind": "request",
      "body": "I need a 5 page website for my bakery. Something modern. I will send the photos.",
      "reviewed_char_count": 79,
      "dropped_count": 0,
      "engine_version": "1.0.0",
      "created_at": "2026-12-10T09:11:00Z"
    }
  ],
  "pagination": { "page": 1, "per_page": 50, "total": 1, "total_pages": 1 }
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Review not found |

---

### `POST /v1/reviews/:review_id/messages`

**Purpose**: Submit a new message (original request or client reply). The server runs the analysis engine and stores findings atomically with the message.
**Auth**: JWT + owner or editor
**PRD features**: M3 (classifier), M4 (quoted evidence), M5 (evidence guard), M6 (vague/hedge), M7 (missing decisions) — these are all applied server-side before the response is returned.
**Rate limit**: 20 per minute per user (analysis is compute-intensive).

#### Request

```
POST /v1/reviews/00000000-0000-0000-0000-000000000100/messages
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "kind": "client_reply",
  "body": "Budget is around £2,000. I want it done by Christmas."
}
```

| Field | Type | Required | Constraint |
|---|---|---|---|
| `kind` | string | yes | `"request"` only if `sequence_no` will be 1; `"client_reply"` for all subsequent |
| `body` | string | yes | 1–50,000 chars |

The server assigns `sequence_no` as `MAX(sequence_no) + 1`.

#### Success `201`

The response includes the created message and all findings derived from it, plus a summary of which prior findings are now superseded (V2-2 change tracking).

```json
{
  "message": {
    "id": "00000000-0000-0000-0000-000000000201",
    "review_id": "00000000-0000-0000-0000-000000000100",
    "sequence_no": 2,
    "kind": "client_reply",
    "body": "Budget is around £2,000. I want it done by Christmas.",
    "reviewed_char_count": 52,
    "dropped_count": 0,
    "engine_version": "1.0.0",
    "created_at": "2026-12-10T10:00:00Z"
  },
  "findings": [
    {
      "id": "00000000-0000-0000-0000-000000000305",
      "label": "unclear",
      "category": "budget",
      "flag": "hedged",
      "quote": "around £2,000",
      "quote_start": 10,
      "quote_end": 23,
      "supersedes_finding_id": null
    },
    {
      "id": "00000000-0000-0000-0000-000000000306",
      "label": "confirmed",
      "category": "date",
      "flag": null,
      "quote": "done by Christmas",
      "quote_start": 34,
      "quote_end": 51,
      "supersedes_finding_id": "00000000-0000-0000-0000-000000000304"
    }
  ],
  "dropped_count": 0,
  "superseded_count": 1
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Missing `body`, wrong `kind` for position |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Review not found |
| 413 | `body_too_large` | `body` over 50,000 chars |
| 422 | `evidence_guard_failed` | Engine produced a quote that did not match (should not happen; indicates engine bug) |
| 429 | `rate_limit_exceeded` | — |

---

## 12. Findings

> **Table**: `findings`
> **PRD features**: M3, M4, M5, M6, M7, V2-2

Findings are **append-only** (DATABASE.md section 1). The API has no `PATCH` or `DELETE` on individual findings. Superseding is done by submitting a new message.

---

### `GET /v1/reviews/:review_id/findings`

**Purpose**: List all current (non-superseded) findings for a review.
**Auth**: JWT + any role
**Pagination**: Cursor. Default `limit=50`.
**Filters**: `label`, `category`, `flag`, `message_id`.

Passing `?all=true` returns superseded findings too (useful for V2-2 change history display).

#### Request

```
GET /v1/reviews/00000000-0000-0000-0000-000000000100/findings?label=confirmed
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "data": [
    {
      "id": "00000000-0000-0000-0000-000000000301",
      "review_id": "00000000-0000-0000-0000-000000000100",
      "message_id": "00000000-0000-0000-0000-000000000200",
      "decision_type": { "id": 2, "code": "size", "name": "Size or scope" },
      "label": "confirmed",
      "category": "scope_quantity",
      "flag": null,
      "quote": "5 page website",
      "quote_start": 9,
      "quote_end": 23,
      "supersedes_finding_id": null,
      "is_superseded": false,
      "created_at": "2026-12-10T09:11:00Z"
    }
  ],
  "pagination": { "limit": 50, "next_cursor": null, "has_more": false }
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Review not found |

---

### `GET /v1/reviews/:review_id/findings/:finding_id`

**Purpose**: Return a single finding.
**Auth**: JWT + any role

#### Success `200`

Returns the single finding object (same shape as a list item).

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Finding not found in this review |

---

## 13. Contradictions

> **Table**: `contradictions`
> **PRD feature**: V2-1 contradiction check

---

### `GET /v1/reviews/:review_id/contradictions`

**Purpose**: List all contradictions detected in a review.
**Auth**: JWT + any role
**Filter**: `resolved=true` to include resolved ones (default: unresolved only).

#### Request

```
GET /v1/reviews/00000000-0000-0000-0000-000000000100/contradictions
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "data": [
    {
      "id": "00000000-0000-0000-0000-000000000501",
      "review_id": "00000000-0000-0000-0000-000000000100",
      "finding_a": {
        "id": "00000000-0000-0000-0000-000000000301",
        "quote": "5 page website",
        "label": "confirmed"
      },
      "finding_b": {
        "id": "00000000-0000-0000-0000-000000000302",
        "quote": "ten sections with an online shop",
        "label": "confirmed"
      },
      "resolved_at": null,
      "created_at": "2026-12-10T09:11:00Z"
    }
  ],
  "pagination": { "page": 1, "per_page": 50, "total": 1, "total_pages": 1 }
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Review not found |

---

### `POST /v1/reviews/:review_id/contradictions/:contradiction_id/resolve`

**Purpose**: Mark a contradiction as resolved.
**Auth**: JWT + owner or editor

Sets `contradictions.resolved_at = now()`.

#### Request

```
POST /v1/reviews/00000000-0000-0000-0000-000000000100/contradictions/00000000-0000-0000-0000-000000000501/resolve
Authorization: Bearer <jwt>
```

No body.

#### Success `200`

Returns the updated contradiction object (same shape as list item, with `resolved_at` set).

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Contradiction not found |
| 409 | `already_resolved` | Already resolved |

---

## 14. Brief fields

> **Table**: `brief_fields`
> **PRD features**: M9 (draft brief), M12 (edit and copy)

---

### `GET /v1/reviews/:review_id/brief`

**Purpose**: Return all brief fields for a review, ordered by `sort_order`.
**Auth**: JWT + any role

#### Request

```
GET /v1/reviews/00000000-0000-0000-0000-000000000100/brief
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "data": [
    {
      "id": "00000000-0000-0000-0000-000000000601",
      "review_id": "00000000-0000-0000-0000-000000000100",
      "decision_type": { "id": 2, "code": "size", "name": "Size or scope" },
      "source_finding_id": "00000000-0000-0000-0000-000000000301",
      "field_label": "Size or scope",
      "value": "5 page website",
      "is_user_edited": false,
      "sort_order": 2,
      "created_at": "2026-12-10T09:11:00Z",
      "updated_at": "2026-12-10T09:11:00Z"
    },
    {
      "id": "00000000-0000-0000-0000-000000000602",
      "review_id": "00000000-0000-0000-0000-000000000100",
      "decision_type": { "id": 5, "code": "budget", "name": "Budget" },
      "source_finding_id": null,
      "field_label": "Budget",
      "value": null,
      "is_user_edited": false,
      "sort_order": 5,
      "created_at": "2026-12-10T09:11:00Z",
      "updated_at": "2026-12-10T09:11:00Z"
    }
  ],
  "pagination": { "page": 1, "per_page": 50, "total": 11, "total_pages": 1 }
}
```

`value: null` means "To be confirmed" (DATABASE.md section 1 convention).

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Review not found |

---

### `PATCH /v1/reviews/:review_id/brief/:field_id`

**Purpose**: Update a brief field's value or label (user edit).
**Auth**: JWT + owner or editor
**PRD feature**: M12 edit.

Sets `is_user_edited = true` on the row. This flag prevents the field from being overwritten when a new message is analysed.

#### Request

```
PATCH /v1/reviews/00000000-0000-0000-0000-000000000100/brief/00000000-0000-0000-0000-000000000602
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "value": "£2,000",
  "field_label": "Budget"
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `value` | string or null | no | `null` resets to "To be confirmed"; max 2,000 chars |
| `field_label` | string | no | 1–120 chars |

#### Success `200`

Returns the updated brief field object.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Value over 2,000 chars |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Field not found in this review |

---

## 15. Checklist items

> **Table**: `checklist_items`
> **PRD feature**: M10 (deliverables checklist), M12 (edit)

---

### `GET /v1/reviews/:review_id/checklist`

**Purpose**: Return all non-deleted checklist items, ordered by `sort_order`.
**Auth**: JWT + any role
**Filters**: `status`, `is_done`.

#### Request

```
GET /v1/reviews/00000000-0000-0000-0000-000000000100/checklist
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "data": [
    {
      "id": "00000000-0000-0000-0000-000000000701",
      "review_id": "00000000-0000-0000-0000-000000000100",
      "source_finding_id": "00000000-0000-0000-0000-000000000301",
      "item_text": "5 page website",
      "status": "confirmed",
      "is_done": false,
      "sort_order": 1,
      "created_at": "2026-12-10T09:11:00Z",
      "updated_at": "2026-12-10T09:11:00Z"
    },
    {
      "id": "00000000-0000-0000-0000-000000000702",
      "review_id": "00000000-0000-0000-0000-000000000100",
      "source_finding_id": null,
      "item_text": "Style direction",
      "status": "to_be_confirmed",
      "is_done": false,
      "sort_order": 2,
      "created_at": "2026-12-10T09:11:00Z",
      "updated_at": "2026-12-10T09:11:00Z"
    }
  ],
  "pagination": { "page": 1, "per_page": 50, "total": 2, "total_pages": 1 }
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Review not found |

---

### `POST /v1/reviews/:review_id/checklist`

**Purpose**: Add a user-defined checklist item.
**Auth**: JWT + owner or editor
**PRD feature**: M10 (add item).

#### Request

```
POST /v1/reviews/00000000-0000-0000-0000-000000000100/checklist
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "item_text": "Mobile-responsive layout",
  "sort_order": 3
}
```

New items always have `status: "user_added"` and `source_finding_id: null`.

#### Success `201`

Returns the created item object.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | `item_text` blank or over 500 chars |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Review not found |

---

### `PATCH /v1/reviews/:review_id/checklist/:item_id`

**Purpose**: Update item text, `is_done` flag, or `sort_order`.
**Auth**: JWT + owner or editor
**PRD feature**: M10 (tick, edit), M12 (edit).

#### Request

```
PATCH /v1/reviews/00000000-0000-0000-0000-000000000100/checklist/00000000-0000-0000-0000-000000000701
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "is_done": true
}
```

#### Success `200`

Returns the updated item.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Field constraint violated |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Item not found |

---

### `DELETE /v1/reviews/:review_id/checklist/:item_id`

**Purpose**: Soft-delete a checklist item.
**Auth**: JWT + owner or editor
**PRD feature**: M10 (remove item).

#### Request

```
DELETE /v1/reviews/00000000-0000-0000-0000-000000000100/checklist/00000000-0000-0000-0000-000000000701
Authorization: Bearer <jwt>
```

#### Success `204`

No body.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Item not found |

---

### `POST /v1/reviews/:review_id/checklist/:item_id/restore`

**Purpose**: Restore a soft-deleted checklist item.
**Auth**: JWT + owner or editor
**PRD feature**: M10 (undo remove; mirrors the `UNDO_REMOVE_CHECKLIST_ITEM` action from ARCHITECTURE.md §5.2).

#### Request

```
POST /v1/reviews/00000000-0000-0000-0000-000000000100/checklist/00000000-0000-0000-0000-000000000701/restore
Authorization: Bearer <jwt>
```

No body.

#### Success `200`

Returns the restored item.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Item not found |

---

## 16. Questions

> **Table**: `questions`, `question_findings`
> **PRD features**: M11 (client questions), M12 (edit, remove), V2-6 (ranking by impact)

---

### `GET /v1/reviews/:review_id/questions`

**Purpose**: Return all non-deleted questions, ordered by `sort_order`.
**Auth**: JWT + any role
**Filters**: `priority` (`ask_first`, `ask_next`, `can_wait`), `is_selected`, `decision_type_id`.

#### Request

```
GET /v1/reviews/00000000-0000-0000-0000-000000000100/questions?priority=ask_first
Authorization: Bearer <jwt>
```

#### Success `200`

```json
{
  "data": [
    {
      "id": "00000000-0000-0000-0000-000000000401",
      "review_id": "00000000-0000-0000-0000-000000000100",
      "decision_type": { "id": 5, "code": "budget", "name": "Budget" },
      "question_text": "What budget do you have in mind?",
      "priority": "ask_first",
      "is_selected": true,
      "sort_order": 1,
      "finding_ids": ["00000000-0000-0000-0000-000000000304"],
      "created_at": "2026-12-10T09:11:00Z",
      "updated_at": "2026-12-10T09:11:00Z"
    }
  ],
  "pagination": { "page": 1, "per_page": 50, "total": 2, "total_pages": 1 }
}
```

`finding_ids` are from `question_findings` and link the question to the findings that triggered it.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Review not found |

---

### `POST /v1/reviews/:review_id/questions`

**Purpose**: Add a user-written question.
**Auth**: JWT + owner or editor
**PRD feature**: M11 (user adds their own question).

#### Request

```
POST /v1/reviews/00000000-0000-0000-0000-000000000100/questions
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "question_text": "Will you need an online shop later?",
  "priority": "can_wait"
}
```

User-added questions have `decision_type_id: null` and `is_selected: true` by default.

#### Success `201`

Returns the created question object.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Text blank, over 500 chars, or invalid priority |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Review not found |

---

### `PATCH /v1/reviews/:review_id/questions/:question_id`

**Purpose**: Edit question text, priority, `is_selected`, or `sort_order`.
**Auth**: JWT + owner or editor
**PRD feature**: M12 (edit), V2-6 (priority).

#### Request

```
PATCH /v1/reviews/00000000-0000-0000-0000-000000000100/questions/00000000-0000-0000-0000-000000000401
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "question_text": "What is your rough budget?",
  "is_selected": false
}
```

#### Success `200`

Returns the updated question object.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 400 | `validation_error` | Field constraint violated |
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Question not found |

---

### `DELETE /v1/reviews/:review_id/questions/:question_id`

**Purpose**: Soft-delete a question.
**Auth**: JWT + owner or editor
**PRD feature**: M12 (remove question from the list).

#### Request

```
DELETE /v1/reviews/00000000-0000-0000-0000-000000000100/questions/00000000-0000-0000-0000-000000000401
Authorization: Bearer <jwt>
```

#### Success `204`

No body.

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Viewer role |
| 404 | `not_found` | Question not found |

---

### `GET /v1/reviews/:review_id/questions/copy`

**Purpose**: Return the questions as a formatted plain-text string ready to paste into email or chat.
**Auth**: JWT + any role
**PRD feature**: M12 (copy questions as plain text).

This endpoint mirrors the `engine/format.ts` copy formatter from ARCHITECTURE.md §3, applied server-side to saved questions.

#### Request

```
GET /v1/reviews/00000000-0000-0000-0000-000000000100/questions/copy
Authorization: Bearer <jwt>
```

Query params:
- `selected_only=true` (default) — only `is_selected = true` questions
- `include_greeting=true` (default) — prepend `review_drafts.greeting_text`

#### Success `200`

```json
{
  "text": "Hi, a few questions before I start:\n\n1. What budget do you have in mind?\n2. Are there examples of a style you like?"
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 401 | `unauthenticated` | — |
| 403 | `forbidden` | Not a member |
| 404 | `not_found` | Review not found |

---

## 17. Reference data

> **Tables**: `project_types`, `decision_types`, `project_type_decisions`
> **PRD features**: V2-3 project-type packs, M7 (standard decisions list)

These endpoints are **public** (no auth required) since the reference tables contain no user data. They are served from a CDN-friendly cache with a `Cache-Control: public, max-age=86400` header.

---

### `GET /v1/ref/project-types`

**Purpose**: List all project types.
**Auth**: None

#### Request

```
GET /v1/ref/project-types
```

#### Success `200`

```json
{
  "data": [
    { "id": 1, "code": "general", "name": "General project" },
    { "id": 2, "code": "website", "name": "Website" }
  ]
}
```

---

### `GET /v1/ref/decision-types`

**Purpose**: List all decision types with sort order and why-it-matters text.
**Auth**: None

#### Request

```
GET /v1/ref/decision-types
```

#### Success `200`

```json
{
  "data": [
    {
      "id": 1,
      "code": "deliverable",
      "name": "Deliverable",
      "why_it_matters": "Defines what is being built.",
      "sort_order": 1
    }
  ]
}
```

---

### `GET /v1/ref/project-types/:project_type_id/decisions`

**Purpose**: List the decision types for a project type, with their priority and question wording.
**Auth**: None
**PRD feature**: V2-3 project-type packs.

#### Request

```
GET /v1/ref/project-types/2/decisions
```

#### Success `200`

```json
{
  "data": [
    {
      "decision_type": { "id": 1, "code": "deliverable", "name": "Deliverable" },
      "priority": "ask_first",
      "question_text": "What exactly should I deliver?"
    }
  ]
}
```

#### Errors

| Status | Code | Condition |
|---|---|---|
| 404 | `not_found` | Project type not found |

---

## 18. Endpoint-to-feature map

Every endpoint must map to a PRD feature and a DATABASE.md table. The table below is the authoritative cross-reference. Items without a PRD mapping are flagged.

| Endpoint | Method | PRD feature | Table(s) |
|---|---|---|---|
| `/auth/token` | POST | Prerequisite for L-5 | `users` |
| `/auth/refresh` | POST | Prerequisite for L-5 | — |
| `/auth/logout` | POST | Prerequisite for L-5 | — |
| `/users` | POST | Prerequisite for L-5 | `users` |
| `/users/me` | GET | Prerequisite for L-5 | `users` |
| `/users/me` | PATCH | L-5 | `users` |
| `/users/me` | DELETE | Privacy / GDPR | `users` |
| `/workspaces` | POST | L-5 | `workspaces`, `workspace_members` |
| `/workspaces` | GET | L-5 | `workspaces`, `workspace_members` |
| `/workspaces/:id` | GET | L-5 | `workspaces` |
| `/workspaces/:id` | PATCH | L-5 | `workspaces` |
| `/workspaces/:id` | DELETE | L-5 | `workspaces` |
| `/workspaces/:id/members` | GET | L-5 | `workspace_members` |
| `/workspaces/:id/members` | POST | L-5 | `workspace_members` |
| `/workspaces/:id/members/:uid` | PATCH | L-5 | `workspace_members` |
| `/workspaces/:id/members/:uid` | DELETE | L-5 | `workspace_members` |
| `/workspaces/:id/reviews` | GET | V2-5 | `reviews` |
| `/workspaces/:id/reviews` | POST | V2-5 | `reviews`, `review_drafts` |
| `/reviews/:id` | GET | V2-5 | `reviews`, `review_drafts` |
| `/reviews/:id` | PATCH | V2-5, M12 | `reviews`, `review_drafts` |
| `/reviews/:id` | DELETE | V2-5 | `reviews` |
| `/reviews/:id/restore` | POST | V2-5 | `reviews` |
| `/reviews/:id/hard` | DELETE | Privacy | `reviews` and all children |
| `/reviews/:id/messages` | GET | V2-2 | `review_messages` |
| `/reviews/:id/messages` | POST | M3–M7, V2-2 | `review_messages`, `findings` |
| `/reviews/:id/findings` | GET | M3–M8 | `findings` |
| `/reviews/:id/findings/:fid` | GET | M4, M8 | `findings` |
| `/reviews/:id/contradictions` | GET | V2-1 | `contradictions` |
| `/reviews/:id/contradictions/:cid/resolve` | POST | V2-1 | `contradictions` |
| `/reviews/:id/brief` | GET | M9 | `brief_fields` |
| `/reviews/:id/brief/:fid` | PATCH | M12 | `brief_fields` |
| `/reviews/:id/checklist` | GET | M10 | `checklist_items` |
| `/reviews/:id/checklist` | POST | M10 | `checklist_items` |
| `/reviews/:id/checklist/:iid` | PATCH | M10, M12 | `checklist_items` |
| `/reviews/:id/checklist/:iid` | DELETE | M10 | `checklist_items` |
| `/reviews/:id/checklist/:iid/restore` | POST | M10 | `checklist_items` |
| `/reviews/:id/questions` | GET | M11 | `questions`, `question_findings` |
| `/reviews/:id/questions` | POST | M11 | `questions` |
| `/reviews/:id/questions/:qid` | PATCH | M12, V2-6 | `questions` |
| `/reviews/:id/questions/:qid` | DELETE | M12 | `questions` |
| `/reviews/:id/questions/copy` | GET | M12 | `questions`, `review_drafts` |
| `/ref/project-types` | GET | V2-3 | `project_types` |
| `/ref/decision-types` | GET | M7 | `decision_types` |
| `/ref/project-types/:id/decisions` | GET | V2-3 | `project_type_decisions` |

### ⚠️ Endpoints without a direct PRD mapping

| Endpoint | Reason flagged | Recommendation |
|---|---|---|
| `DELETE /users/me` | No explicit PRD feature; implied by GDPR/privacy principles stated in PRD §3 and §8. | Add a user story to the PRD: *"As a user, I want to delete my account and have my data removed."* |
| `DELETE /reviews/:id/hard` | No explicit PRD feature; derived from DATABASE.md §6 owner hard-delete permission. | Add to PRD as a privacy control, alongside the soft-delete story for V2-5. |
| `POST /reviews/:id/restore` | Implicit in V2-5 (undo delete), but not a named user story. | Add: *"As a freelancer, I want to restore a deleted review within 30 days."* |
| `POST /reviews/:id/contradictions/:cid/resolve` | V2-1 names contradiction *detection*, not resolution. | Extend V2-1's description to include resolving a flagged contradiction. |

### Tables with no API endpoints

| Table | Reason |
|---|---|
| `question_findings` | Managed internally when messages are analysed; exposed read-only via `finding_ids` on question responses. No direct CRUD needed. |
| `review_drafts` | Managed via `PATCH /reviews/:id` (upsert). No separate endpoint. |

---

*End of API.md — v1.0*
