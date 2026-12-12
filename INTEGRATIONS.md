# BriefReady: INTEGRATIONS.md

| | |
|---|---|
| **Product** | BriefReady |
| **Team** | Thehood (Suhrid Sinha, Abhay Singh, Tushar Sinha) |
| **Sources** | `PRD.md`, `ARCHITECTURE.md`, `API.md` |
| **Scope** | Post-MVP server phase and selected Later features. The MVP (M1–M13) uses no external services at runtime. |

> **MVP note.** The MVP processes everything in the browser and stores nothing. None of the
> services below are active until the team moves to the server phase. Each integration is
> documented now so the architecture is clear before the first line of server code is written.

---

## Integration map

| Integration | Triggers when | PRD feature |
|---|---|---|
| [Email — Resend](#1-email--resend) | Signup, magic link, password reset | L-5 team workspace auth |
| [AI — OpenAI](#2-ai--openai) | Optional guarded analysis (opt-in only) | L-1 guarded AI assistance |
| [File storage — Supabase Storage](#3-file-storage--supabase-storage) | PDF/Markdown export | V2-4 export |
| [Payments — Stripe](#4-payments--stripe) | Pro plan billing (future monetisation) | Post-event product decision |
| [Analytics — Plausible](#5-analytics--plausible) | Aggregate usage metrics (privacy-safe) | Post-MVP, opt-in |
| [Error tracking — Sentry](#6-error-tracking--sentry) | Server-side exception capture | Post-MVP server phase |

---

## Service layer rule

**No integration is ever called directly from the frontend.** Every service is wrapped in a
small server-side module in `server/services/`. The API route calls the service; the service
calls the external SDK. This means:

- Swapping Resend for SendGrid is a one-file change.
- Swapping OpenAI for Anthropic is a one-file change.
- API keys never reach the browser bundle.

```
src/
  (browser — no external calls)

server/
  services/
    email.ts          ← wraps Resend SDK
    ai.ts             ← wraps OpenAI SDK
    storage.ts        ← wraps Supabase Storage SDK
    payments.ts       ← wraps Stripe SDK
    analytics.ts      ← wraps Plausible SDK
    errorTracking.ts  ← wraps Sentry SDK
  routes/
    auth.ts           → calls services/email.ts
    reviews.ts        → calls services/ai.ts
    exports.ts        → calls services/storage.ts
    billing.ts        → calls services/payments.ts
  webhooks/
    stripe.ts         → handles Stripe webhook events
```

---

## 1. Email — Resend

### Why Resend

Transactional email is required for signup verification, magic links, and password resets
(`AUTH_SECURITY.md §2`). Resend was chosen over SendGrid or Postmark because it has a
generous free tier (3,000 emails/month), a simple REST API, a first-class Node.js SDK, and
React-based email templates — consistent with the existing React stack.

**PRD connection:** prerequisite for L-5 team workspace auth (signup, magic link, password reset).

### Environment variables

```bash
# Required
RESEND_API_KEY=re_your_api_key_here

# The verified sending domain and address
EMAIL_FROM=noreply@briefready.app

# Optional: override the reply-to address
EMAIL_REPLY_TO=hello@briefready.app
```

Never put `RESEND_API_KEY` in a `VITE_` variable. It must only exist on the server.

### Package

```bash
npm install resend
```

### Service layer: `server/services/email.ts`

```typescript
import { Resend } from "resend";

// The Resend client is created once and reused — SDK manages connection pooling.
const resend = new Resend(process.env.RESEND_API_KEY);

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;           // Plain-text fallback for email clients that block HTML
}

/**
 * Send a single transactional email.
 * Never call resend directly outside this module.
 */
export async function sendEmail(opts: SendEmailOptions): Promise<void> {
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "noreply@briefready.app",
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
  });

  if (error) {
    // Log the Resend error code but not the recipient address (privacy)
    throw new Error(`Email send failed: ${error.message} (${error.name})`);
  }
}

/**
 * Send a magic link email.
 * The raw token is never logged — only the hashed version is stored (AUTH_SECURITY.md §2.3).
 */
export async function sendMagicLink(to: string, link: string): Promise<void> {
  await sendEmail({
    to,
    subject: "Your BriefReady sign-in link",
    html: `<p>Click <a href="${link}">here</a> to sign in. This link expires in 15 minutes.</p>`,
    text: `Sign in to BriefReady: ${link}\n\nThis link expires in 15 minutes.`,
  });
}

/**
 * Send a password reset email.
 */
export async function sendPasswordReset(to: string, link: string): Promise<void> {
  await sendEmail({
    to,
    subject: "Reset your BriefReady password",
    html: `<p>Click <a href="${link}">here</a> to reset your password. This link expires in 1 hour.</p>`,
    text: `Reset your BriefReady password: ${link}\n\nThis link expires in 1 hour.`,
  });
}
```

### Step-by-step setup

1. Create an account at [resend.com](https://resend.com).
2. Add and verify your sending domain (`briefready.app`) under **Domains**. Add the DNS records Resend shows you to your domain registrar.
3. Create an API key under **API Keys** with **Sending access** only (not full access).
4. Add `RESEND_API_KEY` to the host's secret store (Vercel/Netlify environment variables).
5. Add `EMAIL_FROM=noreply@briefready.app` to the same store.
6. Test with a curl call before deploying:
   ```bash
   curl -X POST https://api.resend.com/emails \
     -H "Authorization: Bearer $RESEND_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"from":"noreply@briefready.app","to":["you@example.com"],"subject":"Test","html":"<p>Test</p>","text":"Test"}'
   ```

### Webhooks

Resend does not require webhooks for the basic transactional flows. If you need delivery
tracking (bounces, opens), enable the **Email events** webhook under Resend dashboard →
Webhooks. Verify the `Resend-Signature` header on every incoming request.

### Retries and idempotency

Resend's API is not idempotent by default. The service layer is called once; the caller
(the auth route) is responsible for not retrying on success. If the send fails, the route
returns an error to the client, which prompts the user to try again.

### Error handling

| Resend error | Action |
|---|---|
| `API_KEY_INVALID` | Throw — configuration is wrong; do not retry |
| `SENDING_DOMAIN_NOT_FOUND` | Throw — domain not verified; do not retry |
| `RATE_LIMIT_EXCEEDED` | Wait 1 second, retry once; then throw |
| Network timeout | Retry once after 500 ms; then throw |
| Any 5xx from Resend | Log, return `503 service_unavailable` to the caller |

### Fallback plan

If Resend is unreachable:
- For magic link: return an error asking the user to try password login.
- For signup verification: allow the account to be created; email a "try resending" button.
- For password reset: show a support contact address.

As a code-level swap: replace `server/services/email.ts` with an identical interface backed
by SendGrid (`@sendgrid/mail`) or Nodemailer + SMTP. No other file changes required.

### Rate and cost

| Tier | Emails/month | Cost |
|---|---|---|
| Free | 3,000 | £0 |
| Pro | 50,000 | ~$20/month |

For the initial server launch (L-5 team workspace beta), 3,000 emails/month is sufficient.

### Testing in sandbox mode

Resend does not have a dedicated sandbox environment. Use the following approach:
- In development, set `EMAIL_FROM` to a test address and `RESEND_API_KEY` to a test key.
- Resend's free tier sends real emails; use a dedicated test inbox (e.g. Mailinator) for all development testing.
- For unit tests, mock `resend.emails.send` with `vi.mock`:
  ```typescript
  vi.mock("resend", () => ({
    Resend: vi.fn().mockReturnValue({
      emails: { send: vi.fn().mockResolvedValue({ error: null }) },
    }),
  }));
  ```

---

## 2. AI — OpenAI

### Why OpenAI

PRD feature L-1 describes a "guarded, opt-in AI assistance" layer: optional extraction for
unusual phrasing, still forced through the evidence guard. OpenAI's GPT-4o is chosen as the
first implementation because it has the best instruction-following for structured JSON output,
a stable API, and a TypeScript SDK with built-in retries.

**This integration is opt-in only.** The user must explicitly enable it. The deterministic
engine always runs first; the AI layer supplements, never replaces, it. All AI-produced
findings must pass the evidence guard before display (PRD §3 goal 2, M5).

**PRD connection:** L-1 guarded AI assistance. Not in MVP or V2.

### Environment variables

```bash
# Required for AI features
OPENAI_API_KEY=sk-your_key_here
OPENAI_MODEL=gpt-4o-mini       # Use mini by default; override with gpt-4o for quality testing
OPENAI_MAX_TOKENS=1024          # Cap per request to control cost
OPENAI_TIMEOUT_MS=10000         # Abort if no response in 10 seconds
```

### Package

```bash
npm install openai
```

### Service layer: `server/services/ai.ts`

```typescript
import OpenAI from "openai";
import type { Finding } from "../../src/engine/types";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: Number(process.env.OPENAI_TIMEOUT_MS ?? 10000),
  maxRetries: 2,   // Built-in retry on 429 and 5xx
});

const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

/**
 * Ask the AI to extract additional candidate phrases from the request text.
 * Returns a list of raw quote strings only — the caller is responsible for
 * running them through the evidence guard before treating them as findings.
 *
 * NEVER return AI-generated text as a confirmed finding without guard validation.
 */
export async function extractCandidatesWithAI(
  requestText: string
): Promise<string[]> {
  const response = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: Number(process.env.OPENAI_MAX_TOKENS ?? 1024),
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: [
          "You extract project requirement phrases from a client request.",
          "Return JSON: { \"candidates\": [\"exact phrase from text\", ...] }",
          "Each phrase must be an exact substring of the input text.",
          "Do not paraphrase, infer, or add information not in the text.",
          "Return an empty array if you find nothing new.",
        ].join(" "),
      },
      {
        role: "user",
        content: requestText.slice(0, 8000), // Never send more than MAX_INPUT_CHARS
      },
    ],
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content) as { candidates?: unknown };
  const candidates = parsed.candidates;

  if (!Array.isArray(candidates)) return [];

  // Filter to strings only — never trust the shape of AI output
  return candidates.filter((c): c is string => typeof c === "string");
}

/**
 * Result shape returned to the API route.
 * The route must pass these through the evidence guard before storing findings.
 */
export interface AiExtractionResult {
  candidates: string[];
  model: string;
  promptTokens: number;
  completionTokens: number;
}
```

### Step-by-step setup

1. Create an account at [platform.openai.com](https://platform.openai.com).
2. Under **API keys**, create a new key. Name it `briefready-server`. Copy it immediately — it is not shown again.
3. Set usage limits under **Billing → Usage limits** to cap monthly spend (recommended: $10/month during development).
4. Add `OPENAI_API_KEY` to the host secret store.
5. Test the connection:
   ```bash
   curl https://api.openai.com/v1/models \
     -H "Authorization: Bearer $OPENAI_API_KEY"
   ```

### Evidence guard requirement

**Every string returned by `extractCandidatesWithAI` must pass through the existing evidence
guard before it can become a finding.** The guard verifies `text.slice(start, end) === quote`
exactly. Because the AI is instructed to return exact substrings, most will pass; any that
do not are silently dropped. This is the same guarantee applied to the deterministic engine
(PRD M5) and must never be relaxed.

The route calling `ai.ts` must:
1. Run the deterministic engine first.
2. Call `extractCandidatesWithAI` only if the user has opted in.
3. Run every AI candidate through `extract.ts` offset computation.
4. Run the resulting candidates through `guard.ts`.
5. Merge surviving AI findings with deterministic findings, deduplicating by span.

### Webhooks

OpenAI does not send webhooks. All calls are synchronous request/response.

### Retries and idempotency

The OpenAI SDK retries automatically on `429 Too Many Requests` and 5xx errors (up to
`maxRetries: 2` with exponential backoff). Do not add your own retry loop on top of this.

Calls are not idempotent — a network timeout may have caused the model to process the request
even if no response was received. The safe approach on timeout: return an error to the client
and let them retry the full review. Do not silently retry on the server.

### Error handling

| OpenAI error | Action |
|---|---|
| `AuthenticationError` | Throw — API key wrong or missing; do not retry |
| `RateLimitError` | SDK retries twice automatically; if still failing, return degraded result (deterministic only) |
| `APITimeoutError` | Return deterministic result only; log the timeout |
| `APIConnectionError` | Return deterministic result only; mark AI as unavailable |
| `BadRequestError` | Throw — input may be malformed; log the prompt length |
| Any parse failure on JSON response | Return deterministic result only; log the raw response |

**Fallback:** if the AI call fails for any reason, return the deterministic engine result
unmodified. The user gets a correct (if less complete) result. Never block the response
waiting for a failed AI call.

### Cost and rate limits

| Model | Input | Output | Typical request cost |
|---|---|---|---|
| `gpt-4o-mini` | $0.15 / 1M tokens | $0.60 / 1M tokens | ~$0.0003 per review |
| `gpt-4o` | $5.00 / 1M tokens | $15.00 / 1M tokens | ~$0.009 per review |

A typical BriefReady request is ~200 input tokens. Use `gpt-4o-mini` as the default and
let users opt into `gpt-4o` for higher quality. Set a hard monthly budget limit in the
OpenAI dashboard.

**Rate limits (Tier 1):** 500 RPM, 200,000 TPM for `gpt-4o-mini`. Well above expected
usage for the initial launch.

### Testing in sandbox mode

OpenAI has no sandbox mode. Use these approaches:

- **Unit tests:** mock the entire `openai` module with `vi.mock`.
- **Integration tests:** use a real key with a low-cost model and low `max_tokens`, in a
  separate test environment with its own usage cap.
- **Cost guard:** add a check in `ai.ts` that returns an empty candidate list if
  `NODE_ENV === "test"` and `OPENAI_API_KEY` is a test placeholder.

### Swapping to Anthropic

Replace `server/services/ai.ts` only. The interface (`extractCandidatesWithAI` returning
`string[]`) stays the same. Use `@anthropic-ai/sdk` with `claude-3-haiku-20240307` as the
equivalent of `gpt-4o-mini`.

---

## 3. File storage — Supabase Storage

### Why Supabase Storage

V2-4 (export) requires generating and serving PDF or Markdown files. Supabase Storage is
chosen because it is tightly integrated with the PostgreSQL database already described in
`DATABASE.md` (same project, same dashboard), supports public and signed URLs, has a
generous free tier (1 GB), and uses the standard S3-compatible API — so it can be replaced
with AWS S3 without changing the service interface.

**PRD connection:** V2-4 export (Markdown, PDF). Not in MVP.

### Environment variables

```bash
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
STORAGE_BUCKET_EXPORTS=briefready-exports
```

`SUPABASE_SERVICE_ROLE_KEY` bypasses Row Level Security and must only exist server-side.
Never use the `anon` key for server-to-server storage operations.

### Package

```bash
npm install @supabase/supabase-js
```

### Service layer: `server/services/storage.ts`

```typescript
import { createClient } from "@supabase/supabase-js";

// Use the service role client on the server — it bypasses RLS for storage.
// Never expose this key to the browser.
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BUCKET = process.env.STORAGE_BUCKET_EXPORTS ?? "briefready-exports";

/**
 * Upload an export file and return a signed URL valid for 1 hour.
 * The file is stored under a path scoped to the workspace and review.
 */
export async function uploadExport(opts: {
  workspaceId: string;
  reviewId: string;
  filename: string;
  content: Buffer;
  contentType: "text/markdown" | "application/pdf";
}): Promise<string> {
  const path = `${opts.workspaceId}/${opts.reviewId}/${opts.filename}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, opts.content, {
      contentType: opts.contentType,
      upsert: true, // Replace if the user re-exports the same review
    });

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const { data, error: urlError } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, 3600); // 1-hour signed URL

  if (urlError || !data?.signedUrl) {
    throw new Error(`Failed to create signed URL: ${urlError?.message}`);
  }

  return data.signedUrl;
}

/**
 * Delete all export files for a review (called when a review is hard-deleted).
 */
export async function deleteReviewExports(
  workspaceId: string,
  reviewId: string
): Promise<void> {
  const prefix = `${workspaceId}/${reviewId}/`;
  const { data: files } = await supabase.storage.from(BUCKET).list(prefix);
  if (!files || files.length === 0) return;

  const paths = files.map((f) => `${prefix}${f.name}`);
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) throw new Error(`Storage delete failed: ${error.message}`);
}
```

### Step-by-step setup

1. Create a Supabase project (or use the same project as the database).
2. In the Supabase dashboard, go to **Storage → Buckets → Create bucket**.
   - Name: `briefready-exports`
   - Public: **No** (all access is through signed URLs)
3. Add a bucket policy to restrict access to the service role:
   - Under **Policies**, add a policy allowing `INSERT`, `SELECT`, `DELETE` for the `service_role` only.
4. Copy the **Service Role Key** from **Settings → API**.
5. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `STORAGE_BUCKET_EXPORTS` to the host secret store.

### Idempotency

`upsert: true` in the upload call makes re-exporting idempotent — the same path is overwritten
rather than creating duplicate files.

### Signed URL expiry

Signed URLs expire after 1 hour. The API returns the URL immediately on export; if the user
needs it again, they re-export, which re-uploads (upsert) and returns a fresh URL.

### Webhooks

Supabase Storage does not send webhooks. The route that calls `uploadExport` stores the
resulting URL in the database alongside the review record.

### Error handling

| Error | Action |
|---|---|
| Upload fails (network) | Retry once after 1 second; then return `503` |
| Bucket not found | Throw — configuration error; do not retry |
| Signed URL creation fails | Retry once; then return `500` with a support reference |
| Delete fails | Log and swallow — a failed delete during review hard-delete does not block the user |

### Fallback plan

If Supabase Storage is unavailable, the export endpoint returns `503` and the user is shown
"Export is temporarily unavailable." No data is lost. As a code-level swap: replace
`server/services/storage.ts` with an S3 implementation using `@aws-sdk/client-s3` and
`getSignedUrl`. The interface (`uploadExport` / `deleteReviewExports`) stays the same.

### Cost and rate limits

| Tier | Storage | Bandwidth | Cost |
|---|---|---|---|
| Free | 1 GB | 2 GB/month | £0 |
| Pro | 100 GB | 200 GB/month | $25/month |

Export files are small (< 10 KB each). 1 GB free storage is effectively unlimited for the
foreseeable launch period.

### Testing in sandbox mode

Use a separate Supabase project (free tier) for development and testing. Set
`STORAGE_BUCKET_EXPORTS=briefready-exports-dev` in the development environment. For unit
tests, mock the `@supabase/supabase-js` client:

```typescript
vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn().mockReturnValue({
    storage: {
      from: vi.fn().mockReturnValue({
        upload: vi.fn().mockResolvedValue({ error: null }),
        createSignedUrl: vi.fn().mockResolvedValue({
          data: { signedUrl: "https://example.com/signed" },
          error: null,
        }),
        list: vi.fn().mockResolvedValue({ data: [] }),
        remove: vi.fn().mockResolvedValue({ error: null }),
      }),
    },
  }),
}));
```

---

## 4. Payments — Stripe

### Why Stripe

If BriefReady becomes a paid product after the event (a question the team has explicitly
left open — PRD §8 open question 8), Stripe is the standard choice for subscription billing
in the UK/EU/India market. It handles SCA (Strong Customer Authentication), supports INR,
GBP, and EUR, and has a comprehensive testing mode.

**PRD connection:** no PRD feature yet. This is a future monetisation path. Implement only
if the team decides to charge for a Pro tier.

### Environment variables

```bash
STRIPE_SECRET_KEY=sk_live_your_key_here        # Live key: server only
STRIPE_WEBHOOK_SECRET=whsec_your_secret_here   # From Stripe dashboard → Webhooks
STRIPE_PRO_PRICE_ID=price_your_price_id_here   # Monthly Pro plan price ID
```

For testing, use the test equivalents:
```bash
STRIPE_SECRET_KEY=sk_test_your_test_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_test_secret_here
STRIPE_PRO_PRICE_ID=price_your_test_price_id_here
```

### Package

```bash
npm install stripe
```

### Service layer: `server/services/payments.ts`

```typescript
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
  typescript: true,
  maxNetworkRetries: 2,
});

/**
 * Create a Stripe Checkout session for the Pro plan.
 * Returns the session URL to redirect the user to.
 */
export async function createCheckoutSession(opts: {
  userId: string;
  email: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<string> {
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    customer_email: opts.email,
    line_items: [{ price: process.env.STRIPE_PRO_PRICE_ID, quantity: 1 }],
    success_url: opts.success_url,
    cancel_url: opts.cancel_url,
    client_reference_id: opts.userId, // Echoed in the webhook to link the subscription
    subscription_data: {
      metadata: { briefready_user_id: opts.userId },
    },
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return session.url;
}

/**
 * Create a Stripe Customer Portal session so a subscriber can manage their plan.
 */
export async function createPortalSession(opts: {
  stripeCustomerId: string;
  returnUrl: string;
}): Promise<string> {
  const session = await stripe.billingPortal.sessions.create({
    customer: opts.stripeCustomerId,
    return_url: opts.returnUrl,
  });
  return session.url;
}
```

### Webhook handler: `server/webhooks/stripe.ts`

```typescript
import Stripe from "stripe";
import { Request, Response } from "express";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

/**
 * Stripe sends webhooks for subscription lifecycle events.
 * Verify the signature on every request — never trust unverified webhooks.
 */
export async function handleStripeWebhook(req: Request, res: Response) {
  const sig = req.headers["stripe-signature"] as string;
  let event: Stripe.Event;

  try {
    // req.body must be the raw Buffer, not parsed JSON
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    return res.status(400).json({ error: "Invalid webhook signature" });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.client_reference_id;
      const customerId = session.customer as string;
      // TODO: update users table: set stripe_customer_id, plan = 'pro'
      console.log(`Pro subscription activated for user ${userId}`);
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata.briefready_user_id;
      // TODO: downgrade user to free plan
      console.log(`Pro subscription cancelled for user ${userId}`);
      break;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      // TODO: send a payment failure email via services/email.ts
      console.log(`Payment failed for customer ${invoice.customer}`);
      break;
    }
    default:
      // Acknowledge all other events without acting on them
      break;
  }

  // Always return 200 quickly — Stripe retries on anything else
  res.status(200).json({ received: true });
}
```

**Route setup (raw body required):**
```typescript
// In the Express app, before JSON body-parser for this route
app.post(
  "/webhooks/stripe",
  express.raw({ type: "application/json" }),
  handleStripeWebhook
);
```

### Idempotency

Stripe automatically retries webhook delivery for up to 3 days if your server does not
return `200`. To prevent processing the same event twice, store the event `id` in a
`processed_webhook_events` table (or Redis set) and check it before acting:

```typescript
const alreadyProcessed = await db.query(
  "SELECT 1 FROM processed_webhook_events WHERE event_id = $1",
  [event.id]
);
if (alreadyProcessed.rows.length > 0) return res.status(200).json({ received: true });

await db.query(
  "INSERT INTO processed_webhook_events (event_id) VALUES ($1)",
  [event.id]
);
```

### Error handling

| Error | Action |
|---|---|
| Invalid webhook signature | Return `400` immediately — do not process |
| Database update fails after valid webhook | Log, return `500` — Stripe will retry |
| Checkout session creation fails | Return `502` to the client — do not retry automatically |
| Portal session creation fails | Return `503` to the client |

### Fallback plan

If Stripe is unavailable: the billing route returns `503`. Existing subscribers keep access
(subscription status is stored in the database, not checked live on every request). New
subscriptions cannot be created until Stripe recovers.

### Cost

Stripe charges **1.4% + 20p** per transaction for UK/EU cards, **1.5% + 20p** for non-EEA
cards (Stripe pricing, 2024). No monthly fee for the standard plan. At £10/month Pro plan,
the fee is approximately £0.34 per subscription per month.

### Testing in sandbox mode

Use `sk_test_*` keys and test card numbers from [stripe.com/docs/testing](https://stripe.com/docs/testing):

| Card | Behaviour |
|---|---|
| `4242 4242 4242 4242` | Payment succeeds |
| `4000 0000 0000 9995` | Payment is declined |
| `4000 0025 0000 3155` | Requires 3D Secure authentication |

For webhook testing, use the [Stripe CLI](https://stripe.com/docs/stripe-cli):
```bash
stripe listen --forward-to localhost:3000/webhooks/stripe
stripe trigger checkout.session.completed
```

---

## 5. Analytics — Plausible

### Why Plausible

After the event, if the team needs aggregate usage metrics, Plausible is chosen over Google
Analytics because it is privacy-safe (no cookies, no personal data, no consent banner
required under GDPR), self-hostable, and consistent with the product's privacy promise
("text stays in your browser"). It tracks page views and custom events only — never user
text.

**PRD connection:** post-event, opt-in metric collection (PRD §7 "after the event" section).
Not active during the MVP or server launch.

### Environment variables

```bash
PLAUSIBLE_DOMAIN=briefready.app
PLAUSIBLE_API_KEY=your_api_key_here   # For server-side event tracking only; not needed for the script tag
```

### Integration approach

Plausible is loaded as a script tag, not an SDK, in the production HTML only:

```html
<!-- Only in production builds (injected by Vite plugin or server template) -->
<script
  defer
  data-domain="briefready.app"
  src="https://plausible.io/js/script.js"
></script>
```

### Events tracked

| Event | When fired | Data sent |
|---|---|---|
| `pageview` | Automatic (page load) | URL path, referrer, screen size |
| `review_completed` | After `REVIEW_SUCCESS` state action | None (no user text ever sent) |
| `copy_action` | After clipboard write succeeds | `type`: `brief`/`checklist`/`questions` |
| `example_loaded` | After `LOAD_EXAMPLE` action | None |

**What is never tracked:** input text, found findings, question content, brief field values, or
any personally identifiable information.

### Service layer: `server/services/analytics.ts`

```typescript
/**
 * Server-side event tracking for cases where the browser script cannot fire
 * (e.g. API-only operations). Most tracking is done client-side via the
 * Plausible script tag.
 */
export async function trackServerEvent(
  event: string,
  domain: string = process.env.PLAUSIBLE_DOMAIN ?? "briefready.app",
  props: Record<string, string> = {}
): Promise<void> {
  if (!process.env.PLAUSIBLE_API_KEY) return; // Silently skip in development

  await fetch("https://plausible.io/api/event", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.PLAUSIBLE_API_KEY}`,
    },
    body: JSON.stringify({ name: event, domain, props }),
  }).catch(() => {
    // Analytics failures must never surface to the user
  });
}
```

### Fallback plan

If Plausible is unreachable, analytics events are silently dropped. The product still works.
Plausible is a non-critical service; failures must never cause errors visible to the user.

### Cost

| Plan | Sites | Pageviews/month | Cost |
|---|---|---|---|
| Free trial | 1 | 10,000 | 30 days |
| Growth | Unlimited | 10,000 | $9/month |
| Self-hosted | Unlimited | Unlimited | Hosting cost only |

---

## 6. Error tracking — Sentry

### Why Sentry

When the server phase launches, unhandled exceptions need to be captured and alerted on
without storing user content. Sentry is the standard choice — it has a generous free tier,
supports Node.js and React, and allows fine-grained data scrubbing so user text is stripped
before it reaches Sentry's servers.

**PRD connection:** post-MVP operational requirement. Not active on the static MVP.

### Environment variables

```bash
SENTRY_DSN=https://your_key@sentry.io/your_project_id
SENTRY_ENVIRONMENT=production     # or staging, development
SENTRY_TRACES_SAMPLE_RATE=0.1    # 10% of transactions; increase if needed
```

### Package

```bash
npm install @sentry/node        # Server
npm install @sentry/react       # Browser (optional for the React app)
```

### Service layer: `server/services/errorTracking.ts`

```typescript
import * as Sentry from "@sentry/node";

export function initSentry(): void {
  if (!process.env.SENTRY_DSN) return; // Skip in development

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT ?? "development",
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),

    beforeSend(event) {
      // Strip any request body — user text must never reach Sentry
      if (event.request?.data) delete event.request.data;
      // Strip user email from the event
      if (event.user?.email) delete event.user.email;
      return event;
    },
  });
}

/**
 * Capture a server-side exception.
 * Never pass user text as additional context.
 */
export function captureException(err: unknown, context?: Record<string, string>): void {
  Sentry.captureException(err, { extra: context });
}
```

### Data scrubbing rules

| Data | Action |
|---|---|
| Request body (contains user text) | Deleted in `beforeSend` |
| User email | Deleted in `beforeSend` |
| JWT token values | Redacted by Sentry's default scrubbing |
| Stack traces | Kept — they contain only code paths, not user data |
| Error message | Kept — must never include user text (follow `ARCHITECTURE.md §6.3`) |

### Fallback plan

If Sentry is unreachable, exceptions are logged to the server's standard logger only. The
product continues to work. Sentry is a non-critical observability tool.

### Cost

| Plan | Errors/month | Cost |
|---|---|---|
| Free | 5,000 | £0 |
| Team | 50,000 | $26/month |

5,000 errors/month is more than enough for the initial server launch.

### Testing

Trigger a test error after initialising Sentry:
```typescript
Sentry.captureException(new Error("Sentry connection test — delete me"));
```
Check the Sentry dashboard for the event within 30 seconds.

---

## Swapping any integration

Each service layer exports a stable interface. Swapping the underlying provider means:

1. Replace the file in `server/services/`.
2. Update the environment variables.
3. Run the existing integration tests (which mock the service layer, not the provider).
4. No changes to routes, webhooks, or the frontend.

| Service | Swap to | Interface file |
|---|---|---|
| Resend | SendGrid, Postmark, Nodemailer | `server/services/email.ts` |
| OpenAI | Anthropic Claude, local Ollama | `server/services/ai.ts` |
| Supabase Storage | AWS S3, Cloudflare R2 | `server/services/storage.ts` |
| Stripe | Paddle, Razorpay (for India) | `server/services/payments.ts` |
| Plausible | Fathom, self-hosted Umami | `server/services/analytics.ts` |
| Sentry | Datadog, Rollbar, self-hosted GlitchTip | `server/services/errorTracking.ts` |
