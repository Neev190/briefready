# BriefReady: DATABASE.md

| | |
|---|---|
| Product | BriefReady |
| Team | Thehood |
| Status | v1.0 **proposal for a post-MVP server phase. Not part of the Round 2 build.** |
| Database | PostgreSQL 15 or later |
| Sources | `PRD.md`, `ARCHITECTURE.md`, `DESIGN.md` |

## 0. Read this first

**The MVP has no database.** PRD goal 6 and non-goals rule out server-side storage, and ARCHITECTURE.md section 2 says "Database: None". Nothing here should be built before that decision changes.

This design covers what would need storage later:

| Feature | Needs a server database? | Covered by |
|---|---|---|
| M1 to M13 (MVP) | No, in-memory state only | n/a |
| V2-5 local history | No, on the device only | Section 9 (IndexedDB) |
| V2-1 contradictions | Only if reviews are saved | `contradictions` |
| V2-2 client-reply loop | Only if reviews are saved | `review_messages`, `findings.supersedes_finding_id` |
| V2-3 project-type packs | No (rule files), unless edited per server | `project_types`, `project_type_decisions` |
| L-5 team workspace | **Yes** | `users`, `workspaces`, `workspace_members` |

L-2 (client form), L-3 (capture tools) and L-6 (quotes) are not modelled.

Before adopting it, the team must update the PRD and ARCHITECTURE.md, replace the "stays in your browser" notice, and get users' consent to store client text.

## 1. Conventions

- Names are `snake_case`; tables are plural.
- Every table has `created_at` and `updated_at` (`timestamptz`, default `now()`, maintained by trigger).
- Entity ids are `uuid` (`gen_random_uuid()`); small reference tables use identity `smallint`.
- Fixed value sets are `text` with `CHECK`, which is easier to change than enum types.
- Code names map as `askFirst` to `ask_first`, `askNext` to `ask_next`, `canWait` to `can_wait`.
- A brief field with `value IS NULL` means "To be confirmed". The phrase itself is never stored as a value.

### Soft delete

| Tables | Behaviour | Why |
|---|---|---|
| `users`, `workspaces`, `workspace_members`, `reviews`, `checklist_items`, `questions` | `deleted_at` | Users remove these and may want undo |
| `review_messages`, `findings` | None, append-only | They are the evidence |
| `review_drafts`, `brief_fields`, `contradictions` | None | Live and die with the review; contradictions are resolved, not deleted |
| `question_findings`, reference tables | None | Links and configuration |

Soft delete is not privacy deletion. Deleted reviews and workspaces are purged after 30 days, and an owner can hard-delete a review at once. Account erasure needs a separate procedure that anonymises the `users` row, because `reviews.created_by` references it.

## 2. ER diagram

```mermaid
erDiagram
    users ||--o{ workspace_members : joins
    workspaces ||--o{ workspace_members : has
    workspaces ||--o{ reviews : owns
    users ||--o{ reviews : creates
    project_types ||--o{ reviews : classifies
    project_types ||--o{ project_type_decisions : includes
    decision_types ||--o{ project_type_decisions : "appears in"
    reviews ||--o| review_drafts : "has draft"
    reviews ||--o{ review_messages : contains
    reviews ||--o{ findings : has
    review_messages ||--o{ findings : evidences
    decision_types |o--o{ findings : topic
    findings |o--o| findings : supersedes
    reviews ||--o{ contradictions : has
    findings ||--o{ contradictions : "side a"
    findings ||--o{ contradictions : "side b"
    reviews ||--o{ brief_fields : has
    findings |o--o{ brief_fields : sources
    decision_types |o--o{ brief_fields : topic
    reviews ||--o{ checklist_items : has
    findings |o--o{ checklist_items : sources
    reviews ||--o{ questions : has
    decision_types |o--o{ questions : topic
    questions ||--o{ question_findings : "asked because"
    findings ||--o{ question_findings : triggers
    reviews ||--o{ question_findings : scopes
```

## 3. Relationships

**One-to-one**
- `reviews` to `review_drafts`: the draft's primary key is also its foreign key, so a review has at most one. It holds the editable greeting and the "has edits" flag.
- `findings` to `findings` (supersedes): a finding can replace at most one older finding, and be replaced at most once.

**One-to-many**
- A workspace has many reviews; a user creates many reviews.
- A review has many messages (the original request, then replies), findings, brief fields, checklist items, questions and contradictions.
- A message evidences many findings. A Missing finding has no message, because there is nothing to quote.
- A finding can source several brief fields or checklist items.

**Many-to-many**
- `users` and `workspaces`, through `workspace_members` (which carries the role).
- `project_types` and `decision_types`, through `project_type_decisions` (priority and question wording).
- `questions` and `findings`, through `question_findings`. One question per topic can cover several vague phrases.
- `findings` with `findings`, through `contradictions`. Each pair is stored once.

**Normalisation.** Label counts, open items and "current findings" are derived by query. Two things are repeated on purpose: `review_id` on child tables, so composite foreign keys block links between different reviews; and the text of briefs and questions, because users edit it and later rule changes must not rewrite it.

## 4. Tables

"PK" is primary key and "FK" is foreign key. Every table also has `created_at timestamptz NOT NULL DEFAULT now()` and `updated_at timestamptz NOT NULL DEFAULT now()`. The exact definitions are in section 10.

### users

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | uuid | PK | no | `gen_random_uuid()` |  |
| `email` | text |  | no |  | `CHECK (position('@' in email) > 1 AND char_length(email) <= 254)` |
| `display_name` | text |  | no |  | `CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80)` |
| `deleted_at` | timestamptz |  | yes |  |  |

### workspaces

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | uuid | PK | no | `gen_random_uuid()` |  |
| `name` | text |  | no |  | `CHECK (char_length(btrim(name)) BETWEEN 1 AND 80)` |
| `deleted_at` | timestamptz |  | yes |  |  |

### workspace_members

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `workspace_id` | uuid | FK workspaces.id, cascade | no |  |  |
| `user_id` | uuid | FK users.id, cascade | no |  |  |
| `role` | text |  | no | `'editor'` | `CHECK (role IN ('owner','editor','viewer'))` |
| `deleted_at` | timestamptz |  | yes |  |  |

Table constraints:

- `PRIMARY KEY (workspace_id, user_id)`

### project_types

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | smallint | PK | no | `identity` |  |
| `code` | text |  | no |  | `UNIQUE; CHECK (code ~ '^[a-z_]+$')` |
| `name` | text |  | no |  |  |

### decision_types

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | smallint | PK | no | `identity` |  |
| `code` | text |  | no |  | `UNIQUE; CHECK (code ~ '^[a-z_]+$')` |
| `name` | text |  | no |  |  |
| `why_it_matters` | text |  | no |  |  |
| `sort_order` | smallint |  | no |  | `UNIQUE` |

### project_type_decisions

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `project_type_id` | smallint | FK project_types.id, cascade | no |  |  |
| `decision_type_id` | smallint | FK decision_types.id, restrict | no |  |  |
| `priority` | text |  | no | `'ask_next'` | `CHECK (priority IN ('ask_first','ask_next','can_wait'))` |
| `question_text` | text |  | no |  |  |

Table constraints:

- `PRIMARY KEY (project_type_id, decision_type_id)`

### reviews

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | uuid | PK | no | `gen_random_uuid()` |  |
| `workspace_id` | uuid | FK workspaces.id, cascade | no |  |  |
| `created_by` | uuid | FK users.id, restrict | no |  |  |
| `project_type_id` | smallint | FK project_types.id, restrict | no |  |  |
| `title` | text |  | no | `'Untitled request'` | `CHECK (char_length(title) BETWEEN 1 AND 120)` |
| `deleted_at` | timestamptz |  | yes |  |  |

### review_drafts

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `review_id` | uuid | PK; FK reviews.id, cascade | no |  |  |
| `greeting_text` | text |  | no | `'Hi, a few questions before I start:'` | `CHECK (char_length(greeting_text) <= 500)` |
| `has_edits` | boolean |  | no | `false` |  |

### review_messages

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | uuid | PK | no | `gen_random_uuid()` |  |
| `review_id` | uuid | FK reviews.id, cascade | no |  |  |
| `sequence_no` | integer |  | no |  | `CHECK (sequence_no >= 1)` |
| `kind` | text |  | no |  | `CHECK (kind IN ('request','client_reply'))` |
| `body` | text |  | no |  | `CHECK (char_length(body) BETWEEN 1 AND 50000)` |
| `reviewed_char_count` | integer |  | no |  | `CHECK (reviewed_char_count >= 0)` |
| `dropped_count` | integer |  | no | `0` | `CHECK (dropped_count >= 0)` |
| `engine_version` | text |  | no |  |  |

Table constraints:

- `UNIQUE (review_id, sequence_no)`
- `UNIQUE (id, review_id)`
- `CHECK (reviewed_char_count <= char_length(body))`
- `CHECK ((sequence_no = 1) = (kind = 'request'))`

### findings

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | uuid | PK | no | `gen_random_uuid()` |  |
| `review_id` | uuid | FK reviews.id, cascade | no |  |  |
| `message_id` | uuid |  | yes |  |  |
| `decision_type_id` | smallint | FK decision_types.id, restrict | yes |  |  |
| `supersedes_finding_id` | uuid |  | yes |  |  |
| `label` | text |  | no |  | `CHECK (label IN ('confirmed','unclear','missing'))` |
| `category` | text |  | yes |  | `CHECK (category IN ('deliverable','feature','scope_quantity','date','budget', 'responsibility','technology_constraint','exclusion'))` |
| `flag` | text |  | yes |  | `CHECK (flag IN ('vague_term','hedged'))` |
| `quote` | text |  | yes |  | `CHECK (char_length(quote) >= 1)` |
| `quote_start` | integer |  | yes |  | `CHECK (quote_start >= 0)` |
| `quote_end` | integer |  | yes |  |  |

Table constraints:

- `UNIQUE (id, review_id)`
- `FOREIGN KEY (message_id, review_id) REFERENCES review_messages (id, review_id) ON DELETE CASCADE`
- `FOREIGN KEY (supersedes_finding_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE`
- `CONSTRAINT findings_evidence_shape CHECK ( (label = 'missing' AND num_nonnulls(message_id, quote, quote_start, quote_end, flag) = 0 AND decision_type_id IS NOT NULL) OR (label <> 'missing' AND num_nonnulls(message_id, quote, quote_start, quote_end) = 4 AND quote_end > quote_start) )`
- `CONSTRAINT findings_flag_never_confirmed CHECK (flag IS NULL OR label = 'unclear')`

### contradictions

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | uuid | PK | no | `gen_random_uuid()` |  |
| `review_id` | uuid | FK reviews.id, cascade | no |  |  |
| `finding_a_id` | uuid |  | no |  |  |
| `finding_b_id` | uuid |  | no |  |  |
| `resolved_at` | timestamptz |  | yes |  |  |

Table constraints:

- `UNIQUE (finding_a_id, finding_b_id)`
- `CHECK (finding_a_id < finding_b_id)`
- `FOREIGN KEY (finding_a_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE`
- `FOREIGN KEY (finding_b_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE`

### brief_fields

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | uuid | PK | no | `gen_random_uuid()` |  |
| `review_id` | uuid | FK reviews.id, cascade | no |  |  |
| `decision_type_id` | smallint | FK decision_types.id, restrict | yes |  |  |
| `source_finding_id` | uuid |  | yes |  |  |
| `field_label` | text |  | no |  |  |
| `value` | text |  | yes |  | `CHECK (char_length(btrim(value)) BETWEEN 1 AND 2000)` |
| `is_user_edited` | boolean |  | no | `false` |  |
| `sort_order` | integer |  | no | `0` |  |

Table constraints:

- `FOREIGN KEY (source_finding_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE`
- `CONSTRAINT brief_value_needs_source CHECK (value IS NULL OR is_user_edited OR source_finding_id IS NOT NULL)`

### checklist_items

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | uuid | PK | no | `gen_random_uuid()` |  |
| `review_id` | uuid | FK reviews.id, cascade | no |  |  |
| `source_finding_id` | uuid |  | yes |  |  |
| `item_text` | text |  | no |  | `CHECK (char_length(btrim(item_text)) BETWEEN 1 AND 500)` |
| `status` | text |  | no | `'to_be_confirmed'` | `CHECK (status IN ('confirmed','to_be_confirmed','user_added'))` |
| `is_done` | boolean |  | no | `false` |  |
| `sort_order` | integer |  | no | `0` |  |
| `deleted_at` | timestamptz |  | yes |  |  |

Table constraints:

- `FOREIGN KEY (source_finding_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE`
- `CHECK (status <> 'confirmed' OR source_finding_id IS NOT NULL)`

### questions

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `id` | uuid | PK | no | `gen_random_uuid()` |  |
| `review_id` | uuid | FK reviews.id, cascade | no |  |  |
| `decision_type_id` | smallint | FK decision_types.id, restrict | yes |  |  |
| `question_text` | text |  | no |  | `CHECK (char_length(btrim(question_text)) BETWEEN 1 AND 500)` |
| `priority` | text |  | no | `'ask_next'` | `CHECK (priority IN ('ask_first','ask_next','can_wait'))` |
| `is_selected` | boolean |  | no | `true` |  |
| `sort_order` | integer |  | no | `0` |  |
| `deleted_at` | timestamptz |  | yes |  |  |

Table constraints:

- `UNIQUE (id, review_id)`

### question_findings

| Column | Type | Key | Null | Default | Constraint |
|---|---|---|---|---|---|
| `question_id` | uuid |  | no |  |  |
| `finding_id` | uuid |  | no |  |  |
| `review_id` | uuid | FK reviews.id, cascade | no |  |  |

Table constraints:

- `PRIMARY KEY (question_id, finding_id)`
- `FOREIGN KEY (question_id, review_id) REFERENCES questions (id, review_id) ON DELETE CASCADE`
- `FOREIGN KEY (finding_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE`

For composite keys, the columns appear under "Table constraints". Additional partial unique indexes are in section 5.

## 5. Indexes for common queries

| Query | Index |
|---|---|
| Sign in by email | `users_email_active_uq` |
| "My workspaces" | `workspace_members_user_idx` |
| Newest reviews in a workspace | `reviews_workspace_recent_idx` |
| Messages of a review in order | unique `(review_id, sequence_no)` |
| Findings of a review by label (summary counts, tabs) | `findings_review_label_idx` |
| Highlights for one message | `findings_message_idx` |
| Is this finding superseded? | `findings_supersedes_uq` |
| Brief, checklist and questions tabs | `brief_fields_review_idx`, `checklist_items_review_idx`, `questions_review_idx` |
| Questions triggered by a finding | `question_findings_finding_idx` |
| Daily purge | `reviews_purge_idx` |

Current findings of a review:

```sql
SELECT f.* FROM findings f
WHERE f.review_id = $1
  AND NOT EXISTS (SELECT 1 FROM findings n WHERE n.supersedes_finding_id = f.id);
```

## 6. Access rules (row-level security)

The API connects with a login role that is a member of `briefready_app`, never as the table owner or a superuser (both bypass RLS). After authenticating, it runs this in each transaction:

```sql
SELECT set_config('app.user_id', $1, true);
```

The database trusts this value, so only the server may set it. Browsers never connect directly. On Supabase, `app.current_user_id()` would return `auth.uid()` instead, and grants would go to its `authenticated` role.

| Action | Owner | Editor | Viewer | Non-member |
|---|---|---|---|---|
| Read reviews and their content | Yes | Yes | Yes | No |
| Create and edit reviews and drafts | Yes | Yes | No | No |
| Soft-delete a review | Yes | Yes | No | No |
| Hard-delete a review | Yes | No | No | No |
| Rename or delete the workspace, manage members | Yes | No | No | No |
| Change a saved message or finding | No | No | No | No |

A soft-deleted review's row stays visible to members (so it can be restored), so list queries must filter `deleted_at IS NULL`. Its content is hidden until restored.

Creating user accounts and looking up invitees by email belong to a separate server-side auth role.

## 7. What the database enforces, and what it does not

| Rule | Enforced by |
|---|---|
| Every quote is an exact slice of the reviewed text (M5) | `findings_evidence_guard` trigger |
| Hedged or vague points are never Confirmed (M6) | `findings_flag_never_confirmed` |
| Generated brief values come from Confirmed findings (M9) | check and trigger |
| One active question per topic (M11) | `questions_one_per_topic_uq` |

**Offsets differ between JavaScript and PostgreSQL.** JavaScript counts UTF-16 units and PostgreSQL counts characters, so an emoji before a quote shifts the numbers. Convert before saving (`Array.from(text.slice(0, start)).length`) and convert back when reading. Store the message exactly as reviewed, including line endings.

The application must still: keep at least one owner per workspace, set `is_user_edited` honestly, and update brief fields when a reply supersedes a finding. The database cannot judge whether a label is correct.

## 8. Migration order

Run each file in its own transaction, in this order (`seed_dev.sql` already contains `BEGIN` and `COMMIT`). Each depends only on earlier ones.

| # | File | Creates |
|---|---|---|
| 001 | `001_foundation.sql` | `app` schema and helper functions |
| 002 | `002_identity.sql` | Users, workspaces, members |
| 003 | `003_reference.sql` | Project and decision types |
| 004 | `004_reviews.sql` | Reviews, drafts, messages |
| 005 | `005_findings.sql` | Findings, contradictions |
| 006 | `006_outputs.sql` | Brief, checklist, questions |
| 007 | `007_indexes.sql` | Indexes |
| 008 | `008_triggers.sql` | Evidence guard, `updated_at` |
| 009 | `009_security.sql` | Role, grants, RLS |
| 010 | `010_retention.sql` | Purge function |
| 011 | `011_reference_data.sql` | Required reference rows (all environments) |
| none | `seed_dev.sql` | Demo data (development only) |

The migration role needs `CREATEROLE` for 009. Do not apply `FORCE ROW LEVEL SECURITY`: the helper functions rely on the owner bypassing it.

## 9. On-device history (V2-5)

V2-5 should not use the server schema. Use one IndexedDB database, `briefready`, with one object store, `reviews`:

| Property | Content |
|---|---|
| `id` (key) | `crypto.randomUUID()` |
| `title` | string |
| `created_at`, `updated_at` (indexed) | ISO timestamps |
| `schema_version` | integer |
| `original_text`, `result`, `draft` | as in app state |

Delete here is a real delete, with a "delete all" button. Soft delete would keep client text the user believes is gone.

## 10. SQL: migrations and seed data

The question wording and priorities in 011 are placeholders; align them with `engine/rules/questionBank.ts`.

### 001_foundation.sql

```sql
CREATE SCHEMA IF NOT EXISTS app;

CREATE FUNCTION app.set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- The API sets this per transaction after authenticating the caller.
CREATE FUNCTION app.current_user_id() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('app.user_id', true), '')::uuid
$$;
```

### 002_identity.sql

```sql
CREATE TABLE users (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text        NOT NULL CHECK (position('@' in email) > 1 AND char_length(email) <= 254),
  display_name  text        NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz
);

CREATE TABLE workspaces (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz
);

CREATE TABLE workspace_members (
  workspace_id  uuid        NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id       uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role          text        NOT NULL DEFAULT 'editor' CHECK (role IN ('owner','editor','viewer')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz,
  PRIMARY KEY (workspace_id, user_id)
);
```

### 003_reference.sql

```sql
CREATE TABLE project_types (
  id          smallint    GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code        text        NOT NULL UNIQUE CHECK (code ~ '^[a-z_]+$'),
  name        text        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE decision_types (
  id              smallint    GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code            text        NOT NULL UNIQUE CHECK (code ~ '^[a-z_]+$'),
  name            text        NOT NULL,
  why_it_matters  text        NOT NULL,
  sort_order      smallint    NOT NULL UNIQUE,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE project_type_decisions (
  project_type_id   smallint    NOT NULL REFERENCES project_types(id) ON DELETE CASCADE,
  decision_type_id  smallint    NOT NULL REFERENCES decision_types(id) ON DELETE RESTRICT,
  priority          text        NOT NULL DEFAULT 'ask_next' CHECK (priority IN ('ask_first','ask_next','can_wait')),
  question_text     text        NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_type_id, decision_type_id)
);
```

### 004_reviews.sql

```sql
CREATE TABLE reviews (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id     uuid        NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  created_by       uuid        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  project_type_id  smallint    NOT NULL REFERENCES project_types(id) ON DELETE RESTRICT,
  title            text        NOT NULL DEFAULT 'Untitled request' CHECK (char_length(title) BETWEEN 1 AND 120),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz
);

CREATE TABLE review_drafts (
  review_id      uuid        PRIMARY KEY REFERENCES reviews(id) ON DELETE CASCADE,
  greeting_text  text        NOT NULL DEFAULT 'Hi, a few questions before I start:' CHECK (char_length(greeting_text) <= 500),
  has_edits      boolean     NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE review_messages (
  id                   uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id            uuid        NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  sequence_no          integer     NOT NULL CHECK (sequence_no >= 1),
  kind                 text        NOT NULL CHECK (kind IN ('request','client_reply')),
  body                 text        NOT NULL CHECK (char_length(body) BETWEEN 1 AND 50000),
  reviewed_char_count  integer     NOT NULL CHECK (reviewed_char_count >= 0),
  dropped_count        integer     NOT NULL DEFAULT 0 CHECK (dropped_count >= 0),
  engine_version       text        NOT NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (review_id, sequence_no),
  UNIQUE (id, review_id),
  CHECK (reviewed_char_count <= char_length(body)),
  CHECK ((sequence_no = 1) = (kind = 'request'))
);
```

### 005_findings.sql

```sql
CREATE TABLE findings (
  id                     uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id              uuid        NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  message_id             uuid,
  decision_type_id       smallint    REFERENCES decision_types(id) ON DELETE RESTRICT,
  supersedes_finding_id  uuid,
  label                  text        NOT NULL CHECK (label IN ('confirmed','unclear','missing')),
  category               text        CHECK (category IN ('deliverable','feature','scope_quantity','date','budget',
                                                         'responsibility','technology_constraint','exclusion')),
  flag                   text        CHECK (flag IN ('vague_term','hedged')),
  quote                  text        CHECK (char_length(quote) >= 1),
  quote_start            integer     CHECK (quote_start >= 0),
  quote_end              integer,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, review_id),
  FOREIGN KEY (message_id, review_id) REFERENCES review_messages (id, review_id) ON DELETE CASCADE,
  FOREIGN KEY (supersedes_finding_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE,
  CONSTRAINT findings_evidence_shape CHECK (
    (label = 'missing' AND num_nonnulls(message_id, quote, quote_start, quote_end, flag) = 0
       AND decision_type_id IS NOT NULL)
    OR
    (label <> 'missing' AND num_nonnulls(message_id, quote, quote_start, quote_end) = 4
       AND quote_end > quote_start)
  ),
  CONSTRAINT findings_flag_never_confirmed CHECK (flag IS NULL OR label = 'unclear')
);

CREATE TABLE contradictions (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id     uuid        NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  finding_a_id  uuid        NOT NULL,
  finding_b_id  uuid        NOT NULL,
  resolved_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (finding_a_id, finding_b_id),
  CHECK (finding_a_id < finding_b_id),
  FOREIGN KEY (finding_a_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE,
  FOREIGN KEY (finding_b_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE
);
```

### 006_outputs.sql

```sql
CREATE TABLE brief_fields (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id          uuid        NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  decision_type_id   smallint    REFERENCES decision_types(id) ON DELETE RESTRICT,
  source_finding_id  uuid,
  field_label        text        NOT NULL,
  value              text        CHECK (char_length(btrim(value)) BETWEEN 1 AND 2000),  -- NULL = "To be confirmed"
  is_user_edited     boolean     NOT NULL DEFAULT false,
  sort_order         integer     NOT NULL DEFAULT 0,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (source_finding_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE,
  CONSTRAINT brief_value_needs_source CHECK (value IS NULL OR is_user_edited OR source_finding_id IS NOT NULL)
);

CREATE TABLE checklist_items (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id          uuid        NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  source_finding_id  uuid,
  item_text          text        NOT NULL CHECK (char_length(btrim(item_text)) BETWEEN 1 AND 500),
  status             text        NOT NULL DEFAULT 'to_be_confirmed' CHECK (status IN ('confirmed','to_be_confirmed','user_added')),
  is_done            boolean     NOT NULL DEFAULT false,
  sort_order         integer     NOT NULL DEFAULT 0,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  deleted_at         timestamptz,
  FOREIGN KEY (source_finding_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE,
  CHECK (status <> 'confirmed' OR source_finding_id IS NOT NULL)
);

CREATE TABLE questions (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id         uuid        NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  decision_type_id  smallint    REFERENCES decision_types(id) ON DELETE RESTRICT,  -- NULL = user's own question
  question_text     text        NOT NULL CHECK (char_length(btrim(question_text)) BETWEEN 1 AND 500),
  priority          text        NOT NULL DEFAULT 'ask_next' CHECK (priority IN ('ask_first','ask_next','can_wait')),
  is_selected       boolean     NOT NULL DEFAULT true,
  sort_order        integer     NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
  UNIQUE (id, review_id)
);

CREATE TABLE question_findings (
  question_id  uuid        NOT NULL,
  finding_id   uuid        NOT NULL,
  review_id    uuid        NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (question_id, finding_id),
  FOREIGN KEY (question_id, review_id) REFERENCES questions (id, review_id) ON DELETE CASCADE,
  FOREIGN KEY (finding_id, review_id) REFERENCES findings (id, review_id) ON DELETE CASCADE
);
```

### 007_indexes.sql

```sql
CREATE UNIQUE INDEX users_email_active_uq      ON users (lower(email)) WHERE deleted_at IS NULL;
CREATE INDEX workspace_members_user_idx        ON workspace_members (user_id) WHERE deleted_at IS NULL;
CREATE INDEX reviews_workspace_recent_idx      ON reviews (workspace_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX reviews_purge_idx                 ON reviews (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX reviews_created_by_idx            ON reviews (created_by);
CREATE INDEX findings_review_label_idx         ON findings (review_id, label);
CREATE INDEX findings_message_idx              ON findings (message_id);
CREATE UNIQUE INDEX findings_supersedes_uq     ON findings (supersedes_finding_id) WHERE supersedes_finding_id IS NOT NULL;
CREATE INDEX contradictions_review_idx         ON contradictions (review_id);
CREATE INDEX contradictions_b_idx              ON contradictions (finding_b_id);
CREATE INDEX brief_fields_review_idx           ON brief_fields (review_id, sort_order);
CREATE UNIQUE INDEX brief_fields_decision_uq   ON brief_fields (review_id, decision_type_id) WHERE decision_type_id IS NOT NULL;
CREATE INDEX brief_fields_source_idx           ON brief_fields (source_finding_id);
CREATE INDEX checklist_items_review_idx        ON checklist_items (review_id, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX checklist_items_source_idx        ON checklist_items (source_finding_id);
CREATE INDEX questions_review_idx              ON questions (review_id, sort_order) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX questions_one_per_topic_uq ON questions (review_id, decision_type_id)
  WHERE deleted_at IS NULL AND decision_type_id IS NOT NULL;
CREATE INDEX question_findings_finding_idx     ON question_findings (finding_id);
CREATE INDEX question_findings_review_idx      ON question_findings (review_id);
```

### 008_triggers.sql

```sql
-- Evidence guard (M5): the quote must be an exact slice of the reviewed text.
CREATE FUNCTION app.check_finding_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE m record;
BEGIN
  IF NEW.label = 'missing' THEN RETURN NEW; END IF;
  SELECT body, reviewed_char_count INTO m FROM public.review_messages WHERE id = NEW.message_id;
  IF NEW.quote_end > m.reviewed_char_count
     OR substring(m.body FROM NEW.quote_start + 1 FOR NEW.quote_end - NEW.quote_start)
        IS DISTINCT FROM NEW.quote THEN
    RAISE EXCEPTION 'evidence guard: quote does not match message text'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER findings_evidence_guard BEFORE INSERT OR UPDATE ON findings
  FOR EACH ROW EXECUTE FUNCTION app.check_finding_evidence();

-- Generated (not user-edited) brief values and "confirmed" checklist rows need a Confirmed finding.
CREATE FUNCTION app.check_confirmed_source() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE needs_check boolean;
BEGIN
  IF TG_TABLE_NAME = 'brief_fields' THEN
    needs_check := NEW.value IS NOT NULL AND NOT NEW.is_user_edited;
  ELSE
    needs_check := NEW.status = 'confirmed';
  END IF;
  IF needs_check AND NOT EXISTS (
       SELECT 1 FROM public.findings WHERE id = NEW.source_finding_id AND label = 'confirmed') THEN
    RAISE EXCEPTION 'source finding is not confirmed' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER brief_fields_confirmed_only BEFORE INSERT OR UPDATE ON brief_fields
  FOR EACH ROW EXECUTE FUNCTION app.check_confirmed_source();
CREATE TRIGGER checklist_items_confirmed_only BEFORE INSERT OR UPDATE ON checklist_items
  FOR EACH ROW EXECUTE FUNCTION app.check_confirmed_source();

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','workspaces','workspace_members','project_types','decision_types',
    'project_type_decisions','reviews','review_drafts','review_messages','findings','contradictions',
    'brief_fields','checklist_items','questions','question_findings']
  LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()',
                   t || '_set_updated_at', t);
  END LOOP;
END $$;
```

### 009_security.sql

```sql
-- SECURITY DEFINER helpers avoid recursive policies on workspace_members.
CREATE FUNCTION app.is_member(ws uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM workspace_members m JOIN users u ON u.id = m.user_id
    WHERE m.workspace_id = ws AND m.user_id = app.current_user_id()
      AND m.deleted_at IS NULL AND u.deleted_at IS NULL)
$$;

CREATE FUNCTION app.has_role(ws uuid, roles text[]) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT app.is_member(ws) AND EXISTS (
    SELECT 1 FROM workspace_members m JOIN workspaces w ON w.id = m.workspace_id
    WHERE m.workspace_id = ws AND m.user_id = app.current_user_id()
      AND m.role = ANY (roles) AND w.deleted_at IS NULL)
$$;

CREATE FUNCTION app.can_review(rid uuid, roles text[]) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM reviews r
    WHERE r.id = rid AND r.deleted_at IS NULL AND app.has_role(r.workspace_id, roles))
$$;

CREATE FUNCTION app.shares_workspace(other uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM workspace_members m
    WHERE m.user_id = other AND m.deleted_at IS NULL AND app.is_member(m.workspace_id))
$$;

-- The only way to create a workspace: makes the caller its owner in the same step.
CREATE FUNCTION app.create_workspace(workspace_name text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE ws uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = app.current_user_id() AND deleted_at IS NULL) THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = 'insufficient_privilege';
  END IF;
  INSERT INTO workspaces (name) VALUES (workspace_name) RETURNING id INTO ws;
  INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (ws, app.current_user_id(), 'owner');
  RETURN ws;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'briefready_app') THEN
    CREATE ROLE briefready_app NOLOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public, app TO briefready_app;
GRANT SELECT ON users, workspaces, workspace_members, project_types, decision_types,
  project_type_decisions, reviews, review_drafts, review_messages, findings, contradictions,
  brief_fields, checklist_items, questions, question_findings TO briefready_app;
GRANT UPDATE (display_name) ON users TO briefready_app;
GRANT UPDATE (name, deleted_at) ON workspaces TO briefready_app;
GRANT INSERT, UPDATE (role, deleted_at) ON workspace_members TO briefready_app;
GRANT INSERT, UPDATE (title, project_type_id, deleted_at), DELETE ON reviews TO briefready_app;
GRANT INSERT, UPDATE ON review_drafts, brief_fields, checklist_items, questions TO briefready_app;
GRANT INSERT ON review_messages, findings TO briefready_app;          -- evidence is append-only
GRANT INSERT, UPDATE (resolved_at) ON contradictions TO briefready_app;
GRANT INSERT, DELETE ON question_findings TO briefready_app;

ALTER TABLE users             ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces        ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews           ENABLE ROW LEVEL SECURITY;

CREATE POLICY users_select ON users FOR SELECT
  USING (id = app.current_user_id() OR app.shares_workspace(id));
CREATE POLICY users_update ON users FOR UPDATE
  USING (id = app.current_user_id()) WITH CHECK (id = app.current_user_id());

CREATE POLICY workspaces_select ON workspaces FOR SELECT USING (app.is_member(id));
CREATE POLICY workspaces_update ON workspaces FOR UPDATE
  USING (app.has_role(id, '{owner}')) WITH CHECK (app.is_member(id));

CREATE POLICY members_select ON workspace_members FOR SELECT
  USING (user_id = app.current_user_id() OR app.is_member(workspace_id));
CREATE POLICY members_insert ON workspace_members FOR INSERT
  WITH CHECK (app.has_role(workspace_id, '{owner}'));
CREATE POLICY members_update ON workspace_members FOR UPDATE
  USING (app.has_role(workspace_id, '{owner}'));

-- No deleted_at test here, or setting deleted_at (soft delete) would be rejected.
CREATE POLICY reviews_select ON reviews FOR SELECT USING (app.is_member(workspace_id));
CREATE POLICY reviews_insert ON reviews FOR INSERT
  WITH CHECK (app.has_role(workspace_id, '{owner,editor}') AND created_by = app.current_user_id());
CREATE POLICY reviews_update ON reviews FOR UPDATE
  USING (app.has_role(workspace_id, '{owner,editor}'))
  WITH CHECK (app.has_role(workspace_id, '{owner,editor}'));
CREATE POLICY reviews_delete ON reviews FOR DELETE USING (app.has_role(workspace_id, '{owner}'));

-- All review children inherit access from their review.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['review_drafts','review_messages','findings','contradictions',
    'brief_fields','checklist_items','questions','question_findings']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format($p$CREATE POLICY %I ON %I FOR SELECT USING (app.can_review(review_id, '{owner,editor,viewer}'))$p$, t||'_select', t);
    EXECUTE format($p$CREATE POLICY %I ON %I FOR INSERT WITH CHECK (app.can_review(review_id, '{owner,editor}'))$p$, t||'_insert', t);
    EXECUTE format($p$CREATE POLICY %I ON %I FOR UPDATE USING (app.can_review(review_id, '{owner,editor}')) WITH CHECK (app.can_review(review_id, '{owner,editor}'))$p$, t||'_update', t);
    EXECUTE format($p$CREATE POLICY %I ON %I FOR DELETE USING (app.can_review(review_id, '{owner,editor}'))$p$, t||'_delete', t);
  END LOOP;
END $$;
```

### 010_retention.sql

```sql
-- Run daily by a maintenance job. Soft-deleted client text must not live forever.
CREATE FUNCTION app.purge_deleted(retention interval DEFAULT interval '30 days')
RETURNS void LANGUAGE sql AS $$
  DELETE FROM public.reviews    WHERE deleted_at < now() - retention;
  DELETE FROM public.workspaces WHERE deleted_at < now() - retention;
$$;
REVOKE EXECUTE ON FUNCTION app.purge_deleted(interval) FROM PUBLIC;
```

### 011_reference_data.sql

```sql
INSERT INTO project_types (code, name) VALUES ('general','General project'), ('website','Website');

INSERT INTO decision_types (code, name, why_it_matters, sort_order) VALUES
 ('deliverable','Deliverable','Defines what is being built.',1),
 ('size','Size or scope','Changes effort and price.',2),
 ('features','Features','Each feature adds work.',3),
 ('deadline','Deadline','Decides whether the plan is realistic.',4),
 ('budget','Budget','Limits what can be included.',5),
 ('content_owner','Content owner','Missing content delays delivery.',6),
 ('design_direction','Design direction','Avoids restyling after delivery.',7),
 ('technology','Technology','Constraints affect the approach.',8),
 ('hosting','Hosting','Someone has to run it and pay for it.',9),
 ('revisions','Revisions','Prevents unpaid rework.',10),
 ('definition_of_done','Definition of done','Settles when the work is accepted.',11);

INSERT INTO project_type_decisions (project_type_id, decision_type_id, priority, question_text)
SELECT p.id, d.id, q.priority, q.question_text
FROM project_types p
CROSS JOIN (VALUES
 ('deliverable','ask_first','What exactly should I deliver?'),
 ('size','ask_first','How many pages or screens do you need?'),
 ('features','ask_first','Which features must it have?'),
 ('deadline','ask_first','What date do you need it by?'),
 ('budget','ask_first','What budget do you have in mind?'),
 ('content_owner','ask_next','Who will provide the text and images?'),
 ('design_direction','ask_next','Are there examples of a style you like?'),
 ('technology','can_wait','Do you need any particular technology?'),
 ('hosting','can_wait','Who will handle hosting and the domain?'),
 ('revisions','ask_next','How many rounds of changes do you expect?'),
 ('definition_of_done','ask_next','How will we agree the work is finished?')
) AS q(code, priority, question_text)
JOIN decision_types d ON d.code = q.code;
```

### seed_dev.sql

```sql
-- Development only. Fictional data.
BEGIN;
INSERT INTO users (id, email, display_name) VALUES
 ('00000000-0000-0000-0000-000000000001','asha@example.com','Asha'),
 ('00000000-0000-0000-0000-000000000002','rohan@example.com','Rohan');
INSERT INTO workspaces (id, name) VALUES ('00000000-0000-0000-0000-000000000010','Demo studio');
INSERT INTO workspace_members (workspace_id, user_id, role) VALUES
 ('00000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000000001','owner'),
 ('00000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000000002','viewer');
INSERT INTO reviews (id, workspace_id, created_by, project_type_id, title)
SELECT '00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000010',
       '00000000-0000-0000-0000-000000000001', id, 'Bakery website'
FROM project_types WHERE code = 'website';
INSERT INTO review_drafts (review_id) VALUES ('00000000-0000-0000-0000-000000000100');
INSERT INTO review_messages (id, review_id, sequence_no, kind, body, reviewed_char_count, engine_version)
SELECT '00000000-0000-0000-0000-000000000200','00000000-0000-0000-0000-000000000100',1,'request',
       b, char_length(b), 'seed'
FROM (VALUES ('I need a 5 page website for my bakery. Something modern. I will send the photos.')) v(b);

-- Offsets are computed from the stored text, so they always match.
INSERT INTO findings (id, review_id, message_id, decision_type_id, label, category, flag, quote, quote_start, quote_end)
SELECT v.id::uuid, m.review_id, m.id, d.id, v.label, v.category, v.flag, v.quote,
       strpos(m.body, v.quote) - 1, strpos(m.body, v.quote) - 1 + char_length(v.quote)
FROM review_messages m
CROSS JOIN (VALUES
 ('00000000-0000-0000-0000-000000000301','size','confirmed','scope_quantity',NULL,'5 page website'),
 ('00000000-0000-0000-0000-000000000302','design_direction','unclear',NULL,'vague_term','modern'),
 ('00000000-0000-0000-0000-000000000303','content_owner','confirmed','responsibility',NULL,'I will send the photos')
) AS v(id, code, label, category, flag, quote)
JOIN decision_types d ON d.code = v.code
WHERE m.id = '00000000-0000-0000-0000-000000000200';

INSERT INTO findings (id, review_id, decision_type_id, label)
SELECT '00000000-0000-0000-0000-000000000304','00000000-0000-0000-0000-000000000100', id, 'missing'
FROM decision_types WHERE code = 'budget';

INSERT INTO brief_fields (review_id, decision_type_id, source_finding_id, field_label, value, sort_order)
SELECT '00000000-0000-0000-0000-000000000100', d.id, f.id, d.name, f.quote, d.sort_order
FROM decision_types d
LEFT JOIN findings f ON f.decision_type_id = d.id AND f.label = 'confirmed'
  AND f.review_id = '00000000-0000-0000-0000-000000000100';

INSERT INTO checklist_items (review_id, source_finding_id, item_text, status, sort_order) VALUES
 ('00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000301','5 page website','confirmed',1),
 ('00000000-0000-0000-0000-000000000100',NULL,'Style direction','to_be_confirmed',2);

INSERT INTO questions (id, review_id, decision_type_id, question_text, priority, sort_order) VALUES
 ('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000100',
  (SELECT id FROM decision_types WHERE code='budget'),'What budget do you have in mind?','ask_first',1),
 ('00000000-0000-0000-0000-000000000402','00000000-0000-0000-0000-000000000100',
  (SELECT id FROM decision_types WHERE code='design_direction'),'Are there examples of a style you like?','ask_next',2);
INSERT INTO question_findings (question_id, finding_id, review_id) VALUES
 ('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000304','00000000-0000-0000-0000-000000000100'),
 ('00000000-0000-0000-0000-000000000402','00000000-0000-0000-0000-000000000302','00000000-0000-0000-0000-000000000100');
COMMIT;
```
