# BriefReady: DESIGN.md

| | |
|---|---|
| Product | BriefReady |
| Team | Thehood (Suhrid Sinha, Abhay Singh, Tushar Sinha) |
| Source of truth | `PRD.md` (Draft v1, 10 Dec 2026). Feature IDs (M1 to M13, V2-x) refer to it. |
| Status | v1.0, for Round 2 (The Build) |
| Scope | The complete UI design system for the MVP (M1 to M13). V2 and Later features must reuse these tokens and components. |

> **Binding rule.** Every UI built for BriefReady follows this file strictly. Do not add colors, fonts, font sizes, spacings, radii, shadows or breakpoints that are not defined here. If something is missing, add it to this file first (with a contrast check), then use it.

---

## 1. Brand feel and design principles

### 1.1 Brand feel

BriefReady feels like a **careful editor's desk**: calm, precise and trustworthy. It is a utility used in the quiet moment between receiving a client's message and sending a quote, so the interface stays out of the way and lets the client's own words be the most important thing on screen.

| Is | Is not |
|---|---|
| Calm, clear, exact | Playful, loud, gamified |
| Plain-spoken ("To be confirmed") | Jargon-heavy or AI-hype ("magic", "smart") |
| Honest about uncertainty | Confident-sounding when unsure |
| Quietly professional | Corporate-cold or decorative |

**Voice for UI copy:** short, direct, second person, no exclamation marks, no claims of certainty. Use the exact words **Confirmed**, **Unclear**, **Missing** and **To be confirmed** everywhere. Never rename them.

### 1.2 Three design principles

**Principle 1. Evidence before decoration.**
The client's words are the hero. The original request is always visible, quotes are set in their own typeface so they are instantly recognisable as "what the client wrote", and every Confirmed or Unclear point is one click away from its source phrase. Decoration never competes with evidence.

**Principle 2. Never look more certain than we are.**
The product's core rule is "no silent assumptions", and the UI must express it visually. Status is always carried by **text + icon + shape**, never by color alone. Unresolved things must look visibly unresolved (dashed outlines, the literal text "To be confirmed"). Nothing unverified ever looks like a fact.

**Principle 3. Calm control.**
The user is in charge. There is one primary action per view, everything is editable, nothing is sent anywhere automatically, and destructive actions are always confirmed. The interface is quiet: neutral surfaces, one accent color, and status colors used only for status.

---

## 2. Color

### 2.1 Rules

1. Use **only** the tokens below, referenced by name (`var(--color-...)`). Never type a raw HEX in a component.
2. **Primary** = the one main action per view, links, selected states and focus. **Secondary** = supporting accents and the Secondary button's border/text.
3. **Success / Warning / Error** are reserved for the labels **Confirmed / Unclear / Missing** and for system feedback (toasts, form errors). Do not use them decoratively.
4. Status is never shown by color alone. Always pair with the label text and the label icon (section 2.5).
5. Light and dark mode both ship from day one. Follow the system setting (`prefers-color-scheme`); the in-app toggle changes the theme for the current session only. **Nothing is stored** (consistent with PRD goal 6).
6. All text/background pairs in section 2.4 were checked against WCAG 2.2 AA. New pairs must be checked and added to that table.

### 2.2 Palette: light mode

| Token | HEX | Use |
|---|---|---|
| `--color-primary` | `#1B4DB8` | Primary button, links, selected tab, focus ring |
| `--color-primary-hover` | `#153D93` | Primary hover |
| `--color-primary-active` | `#102F72` | Primary pressed |
| `--color-primary-subtle` | `#E4ECFB` | Selected row, selected finding, primary tint |
| `--color-on-primary` | `#FFFFFF` | Text/icons on primary |
| `--color-secondary` | `#0B6E7F` | Secondary accents, Secondary button text and border |
| `--color-bg` | `#F6F7F9` | Page background |
| `--color-surface` | `#FFFFFF` | Cards, panels, inputs, modals, navbar |
| `--color-surface-alt` | `#EDF0F4` | Table headers, code/hover fills, tab track, disabled fill |
| `--color-border` | `#D3D9E1` | Decorative dividers and card borders |
| `--color-border-strong` | `#7A8594` | Borders of interactive controls (inputs, checkboxes, outline buttons) |
| `--color-text` | `#131820` | Body and headings |
| `--color-text-muted` | `#475264` | Secondary text, helper text, placeholders |
| `--color-success` | `#12703A` | Confirmed text and icon |
| `--color-success-subtle` | `#E2F4E8` | Confirmed fill |
| `--color-success-border` | `#8FCBA3` | Confirmed outline (decorative) |
| `--color-warning` | `#8A5100` | Unclear text and icon |
| `--color-warning-subtle` | `#FFF1D2` | Unclear fill |
| `--color-warning-border` | `#E3B459` | Unclear outline (decorative) |
| `--color-error` | `#B4232C` | Missing text and icon, form errors, danger |
| `--color-error-subtle` | `#FDE8E8` | Missing fill, error banner fill |
| `--color-error-border` | `#E59A9F` | Missing outline (decorative) |
| `--color-focus` | `#1B4DB8` | Focus ring (same value as primary) |
| `--color-overlay` | `rgba(19, 24, 32, 0.55)` | Modal backdrop |

### 2.3 Palette: dark mode

| Token | HEX | Use |
|---|---|---|
| `--color-primary` | `#8DB0FF` | Primary button, links, selected tab, focus ring |
| `--color-primary-hover` | `#A9C3FF` | Primary hover |
| `--color-primary-active` | `#C3D5FF` | Primary pressed |
| `--color-primary-subtle` | `#1B2A4D` | Selected row, selected finding |
| `--color-on-primary` | `#0A1020` | Text/icons on primary |
| `--color-secondary` | `#5CCBDD` | Secondary accents |
| `--color-bg` | `#0E1218` | Page background |
| `--color-surface` | `#161B23` | Cards, panels, inputs, modals, navbar |
| `--color-surface-alt` | `#1E2530` | Table headers, hover fills, tab track, disabled fill |
| `--color-border` | `#2C3542` | Decorative dividers and card borders |
| `--color-border-strong` | `#7C8797` | Borders of interactive controls |
| `--color-text` | `#E9EDF3` | Body and headings |
| `--color-text-muted` | `#A6B0BE` | Secondary text, helper text, placeholders |
| `--color-success` | `#4FD38A` | Confirmed text and icon |
| `--color-success-subtle` | `#12301F` | Confirmed fill |
| `--color-success-border` | `#2F7A50` | Confirmed outline (decorative) |
| `--color-warning` | `#F2B94B` | Unclear text and icon |
| `--color-warning-subtle` | `#33270B` | Unclear fill |
| `--color-warning-border` | `#8A6717` | Unclear outline (decorative) |
| `--color-error` | `#FF8A8F` | Missing text and icon, form errors, danger |
| `--color-error-subtle` | `#3A1619` | Missing fill, error banner fill |
| `--color-error-border` | `#9B4247` | Missing outline (decorative) |
| `--color-focus` | `#8DB0FF` | Focus ring |
| `--color-overlay` | `rgba(0, 0, 0, 0.65)` | Modal backdrop |

### 2.4 Verified contrast pairs (WCAG 2.2 AA)

Required: normal text 4.5:1, large text and non-text UI 3:1. Ratios computed from the HEX values above.

| Pair | Light | Dark | Requirement |
|---|---|---|---|
| text on bg | 16.6 | 16.0 | 4.5 |
| text on surface | 17.8 | 14.7 | 4.5 |
| text on surface-alt | 15.6 | 13.1 | 4.5 |
| text-muted on bg | 7.4 | 8.6 | 4.5 |
| text-muted on surface | 7.9 | 7.9 | 4.5 |
| text-muted on surface-alt | 6.9 | 7.0 | 4.5 |
| on-primary on primary | 7.5 | 8.8 | 4.5 |
| on-primary on primary-hover | 9.9 | 10.8 | 4.5 |
| on-primary on primary-active | 12.6 | 12.9 | 4.5 |
| primary (links/text) on surface | 7.5 | 8.1 | 4.5 |
| secondary on surface | 5.9 | 9.1 | 4.5 |
| success on surface / on success-subtle | 6.2 / 5.4 | 9.1 / 7.5 | 4.5 |
| warning on surface / on warning-subtle | 6.5 / 5.8 | 9.7 / 8.2 | 4.5 |
| error on surface / on error-subtle | 6.5 / 5.6 | 7.6 / 7.1 | 4.5 |
| text on success / warning / error / primary subtle | 15.2 to 15.9 | 12.0 to 13.7 | 4.5 |
| border-strong on surface (control edges) | 3.7 | 4.8 | 3.0 |
| border-strong on bg | 3.5 | 5.2 | 3.0 |
| focus ring on bg / surface | 7.0 / 7.5 | 8.8 / 8.1 | 3.0 |

`--color-border` and the three `-border` tokens are **decorative only** (they do not meet 3:1 and must never be the only thing that identifies a control or a status).

### 2.5 Status mapping (the three labels)

| Label | Meaning | Color family | Icon (Lucide) | Shape cue | Quote shown |
|---|---|---|---|---|---|
| **Confirmed** | Explicitly stated by the client | success | `check-circle-2` | Solid underline in original text; solid left border on card | Yes |
| **Unclear** | Mentioned but vague or hedged | warning | `circle-help` | Dashed underline in original text; dashed left border on card | Yes |
| **Missing** | Important decision not settled | error | `circle-dashed` | No text highlight (nothing to quote); dotted left border on card | No |

A badge always contains **icon + label text**. The icon never appears alone, and the label is never shortened.

**Question priority tiers** (M11) deliberately do **not** use status colors, so a priority is never confused with a label:

| Tier | Style |
|---|---|
| Ask first | Filled: `--color-primary` background, `--color-on-primary` text |
| Ask next | Outline: `--color-secondary` text and 1px border |
| Can wait | Neutral: `--color-surface-alt` background, `--color-text-muted` text |

---

## 3. Typography

### 3.1 Font families (only these three)

| Role | Family | Fallback stack | Use |
|---|---|---|---|
| UI | **Inter** | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | All interface text, headings, buttons, labels |
| Client's words | **Source Serif 4** | `Georgia, "Times New Roman", serif` | The original request, quotes, and anything the client wrote |
| Data | **JetBrains Mono** | `ui-monospace, "SF Mono", Menlo, Consolas, monospace` | Counts, character counter, copied plain-text preview only |

Rules:
- **Anything the client wrote is always set in Source Serif 4.** Anything the product wrote is Inter. This is how users tell evidence from interpretation at a glance.
- **Self-host the fonts** (WOFF2, `font-display: swap`). Do not load from a third-party CDN, to stay consistent with the product's privacy promise.
- Load only the weights listed below.

### 3.2 Weights

| Family | Weights loaded |
|---|---|
| Inter | 400 (regular), 500 (medium), 600 (semibold), 700 (bold) |
| Source Serif 4 | 400 (regular), 600 (semibold, for emphasis inside quotes only) |
| JetBrains Mono | 500 |

### 3.3 Size scale

Base size is 16px. Use `rem`. Line heights are unitless.

| Token | Size | Line height | Weight | Letter spacing | Use |
|---|---|---|---|---|---|
| `--text-display` | 36px / 2.25rem | 1.15 | 700 | -0.02em | Home headline (desktop) |
| `--text-h1` | 30px / 1.875rem | 1.2 | 700 | -0.015em | Page title |
| `--text-h2` | 24px / 1.5rem | 1.25 | 600 | -0.01em | Panel and section titles |
| `--text-h3` | 20px / 1.25rem | 1.3 | 600 | 0 | Card group titles, modal titles |
| `--text-h4` | 18px / 1.125rem | 1.35 | 600 | 0 | Card titles |
| `--text-body-lg` | 18px / 1.125rem | 1.6 | 400 | 0 | Home intro text |
| `--text-body` | 16px / 1rem | 1.6 | 400 | 0 | Default body text, inputs, buttons |
| `--text-body-sm` | 14px / 0.875rem | 1.5 | 400 | 0 | Helper text, table cells, badges' neighbours |
| `--text-label` | 14px / 0.875rem | 1.4 | 500 | 0 | Form labels, tab labels, badges |
| `--text-caption` | 12px / 0.75rem | 1.4 | 500 | 0.02em | Captions, counters, timestamps (minimum size in the product) |
| `--text-quote` | 17px / 1.0625rem | 1.65 | 400 | 0 | Original request panel and quotes (Source Serif 4) |
| `--text-mono` | 13px / 0.8125rem | 1.5 | 500 | 0 | Counts, character counter (JetBrains Mono) |

Mobile (below 640px): `--text-display` becomes 30px, `--text-h1` becomes 26px, `--text-h2` becomes 22px. All others stay the same.

### 3.4 Text rules

- Never use a size below 12px. Never use light weights (300 or below).
- Body line length: 45 to 75 characters. Cap prose containers at `max-width: 68ch`.
- Left-align everything. Do not justify. Do not use all caps except the `--text-caption` section eyebrow labels.
- Do not use italics except for the placeholder text "To be confirmed" in editable fields (section 5.4).
- Links are `--color-primary`, underlined always (not only on hover), visited state unchanged.

---

## 4. Spacing, radius, shadows, breakpoints, layers

### 4.1 Spacing scale (4px base)

Use only these tokens for margin, padding and gap.

| Token | Value | Typical use |
|---|---|---|
| `--space-0` | 0 | Reset |
| `--space-1` | 4px | Icon-to-text gap, tight badge padding |
| `--space-2` | 8px | Gap between related controls, badge padding |
| `--space-3` | 12px | Input padding (vertical), small card gaps |
| `--space-4` | 16px | Default card padding (mobile), field gaps |
| `--space-5` | 20px | Card padding (desktop) |
| `--space-6` | 24px | Section gaps inside a panel |
| `--space-8` | 32px | Gap between panels, page padding (desktop) |
| `--space-10` | 40px | Large section separation |
| `--space-12` | 48px | Page top and bottom padding |
| `--space-16` | 64px | Home hero spacing |
| `--space-20` | 80px | Maximum vertical spacing |

### 4.2 Border radius

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | 4px | Highlights (`<mark>`), checkboxes, small chips |
| `--radius-md` | 8px | Buttons, inputs, toasts, table container |
| `--radius-lg` | 12px | Cards, panels |
| `--radius-xl` | 16px | Modals, bottom sheets (top corners) |
| `--radius-full` | 9999px | Badges, tabs track, switches, count pills |

### 4.3 Shadows

Shadows are subtle. Hierarchy comes mainly from borders and surface color.

| Token | Light value | Dark value | Use |
|---|---|---|---|
| `--shadow-none` | none | none | Cards at rest (use 1px `--color-border` instead) |
| `--shadow-sm` | `0 1px 2px rgba(19,24,32,0.06)` | `0 1px 2px rgba(0,0,0,0.40)` | Buttons (Primary), sticky navbar |
| `--shadow-md` | `0 4px 12px rgba(19,24,32,0.08)` | `0 4px 12px rgba(0,0,0,0.45)` | Hovered cards, toasts, dropdowns |
| `--shadow-lg` | `0 12px 32px rgba(19,24,32,0.14)` | `0 12px 32px rgba(0,0,0,0.55)` | Modals, bottom sheets |

### 4.4 Breakpoints

Mobile-first (`min-width`). Desktop is the main device, but every screen must remain fully usable on a 360px phone (PRD assumption).

| Token | Min width | Layout behaviour |
|---|---|---|
| `--bp-xs` | 360px | Smallest supported. Single column, 16px page padding |
| `--bp-sm` | 640px | Larger single column, 24px page padding |
| `--bp-md` | 768px | Tablet. Review screen still stacked; tabs become full-width segmented bar |
| `--bp-lg` | 1024px | Desktop. Review screen becomes two panels side by side |
| `--bp-xl` | 1280px | Wide desktop. Content max width applies, panels gain padding |

- Maximum content width: **1200px**, centered. Home input column: **720px**.
- Page padding: 16px (below `sm`), 24px (`sm` to `lg`), 32px (`lg` and up).
- Never hide core functionality at a smaller breakpoint. Reflow it.

### 4.5 Layers (z-index)

| Token | Value | Use |
|---|---|---|
| `--z-base` | 0 | Content |
| `--z-sticky` | 100 | Navbar, sticky tabs |
| `--z-dropdown` | 200 | Menus, tooltips |
| `--z-modal` | 300 | Modal backdrop and dialog, bottom sheet |
| `--z-toast` | 400 | Toasts (always above modals) |

### 4.6 Motion

| Token | Value | Use |
|---|---|---|
| `--duration-fast` | 120ms | Hover, press, focus |
| `--duration-base` | 200ms | Tab change, toast in, highlight change |
| `--duration-slow` | 300ms | Modal and bottom sheet in |
| `--ease` | `cubic-bezier(0.2, 0, 0, 1)` | All transitions |

Only animate `opacity`, `transform`, `background-color`, `border-color` and `box-shadow`. Under `prefers-reduced-motion: reduce`, set all durations to 0ms and replace the spinner rotation with a static "Working…" text label.

### 4.7 Iconography

- Library: **Lucide** (MIT licence). Disclose it in the repository's tool list.
- Size: 16px inside badges and small buttons, 20px default, 24px in empty states (48px for the empty-state illustration icon).
- Stroke: 1.75px, `currentColor`. Icons inherit text color unless they are label icons (section 2.5).
- Decorative icons get `aria-hidden="true"`. Icon-only buttons need `aria-label`.

### 4.8 CSS custom properties (copy into the app's global stylesheet)

```css
:root {
  /* color: light */
  --color-primary: #1B4DB8;
  --color-primary-hover: #153D93;
  --color-primary-active: #102F72;
  --color-primary-subtle: #E4ECFB;
  --color-on-primary: #FFFFFF;
  --color-secondary: #0B6E7F;
  --color-bg: #F6F7F9;
  --color-surface: #FFFFFF;
  --color-surface-alt: #EDF0F4;
  --color-border: #D3D9E1;
  --color-border-strong: #7A8594;
  --color-text: #131820;
  --color-text-muted: #475264;
  --color-success: #12703A;
  --color-success-subtle: #E2F4E8;
  --color-success-border: #8FCBA3;
  --color-warning: #8A5100;
  --color-warning-subtle: #FFF1D2;
  --color-warning-border: #E3B459;
  --color-error: #B4232C;
  --color-error-subtle: #FDE8E8;
  --color-error-border: #E59A9F;
  --color-focus: #1B4DB8;
  --color-overlay: rgba(19, 24, 32, 0.55);

  --shadow-sm: 0 1px 2px rgba(19,24,32,0.06);
  --shadow-md: 0 4px 12px rgba(19,24,32,0.08);
  --shadow-lg: 0 12px 32px rgba(19,24,32,0.14);

  /* font */
  --font-ui: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-client: "Source Serif 4", Georgia, "Times New Roman", serif;
  --font-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace;

  /* space */
  --space-0: 0; --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px;
  --space-12: 48px; --space-16: 64px; --space-20: 80px;

  /* radius */
  --radius-sm: 4px; --radius-md: 8px; --radius-lg: 12px; --radius-xl: 16px; --radius-full: 9999px;

  /* layers + motion */
  --z-base: 0; --z-sticky: 100; --z-dropdown: 200; --z-modal: 300; --z-toast: 400;
  --duration-fast: 120ms; --duration-base: 200ms; --duration-slow: 300ms;
  --ease: cubic-bezier(0.2, 0, 0, 1);
}

@media (prefers-color-scheme: dark) {
  /* Repeat every declaration from the :root[data-theme="dark"] block below,
     scoped to :root:not([data-theme="light"]) */
  :root:not([data-theme="light"]) { /* same values as :root[data-theme="dark"] */ }
}
:root[data-theme="dark"] {
  --color-primary: #8DB0FF;
  --color-primary-hover: #A9C3FF;
  --color-primary-active: #C3D5FF;
  --color-primary-subtle: #1B2A4D;
  --color-on-primary: #0A1020;
  --color-secondary: #5CCBDD;
  --color-bg: #0E1218;
  --color-surface: #161B23;
  --color-surface-alt: #1E2530;
  --color-border: #2C3542;
  --color-border-strong: #7C8797;
  --color-text: #E9EDF3;
  --color-text-muted: #A6B0BE;
  --color-success: #4FD38A;
  --color-success-subtle: #12301F;
  --color-success-border: #2F7A50;
  --color-warning: #F2B94B;
  --color-warning-subtle: #33270B;
  --color-warning-border: #8A6717;
  --color-error: #FF8A8F;
  --color-error-subtle: #3A1619;
  --color-error-border: #9B4247;
  --color-focus: #8DB0FF;
  --color-overlay: rgba(0, 0, 0, 0.65);

  --shadow-sm: 0 1px 2px rgba(0,0,0,0.40);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.45);
  --shadow-lg: 0 12px 32px rgba(0,0,0,0.55);
}
/* Implementation note: the dark block must appear twice, once inside the
   prefers-color-scheme media query (for :root:not([data-theme="light"])) and once
   for :root[data-theme="dark"], with identical values. */
```

---

## 5. Components

### 5.0 Global state rules (apply to every interactive component)

| State | Rule |
|---|---|
| Default | As specified per component |
| Hover | Visible change in background or border within `--duration-fast`. Pointer devices only (`@media (hover: hover)`) |
| Focus (keyboard) | `:focus-visible`: **2px solid `--color-focus`, 2px offset**. Never removed. Never replaced by color change alone |
| Active / pressed | One step darker (or lighter in dark mode) than hover; no layout shift |
| Disabled | `--color-surface-alt` fill, `--color-text-muted` text, `cursor: not-allowed`, `aria-disabled="true"`. Disabled controls are exempt from contrast rules but must still be legible. Always explain *why* it is disabled in nearby helper text |
| Loading | Control keeps its size, label is replaced by spinner + short text ("Reviewing…"), `aria-busy="true"`, clicks ignored |
| Error | `--color-error` border (2px), error icon, and an error message in text below the control, linked with `aria-describedby`. Never color alone |

Minimum target size: **40px** tall on desktop, **44px** on touch (`pointer: coarse`).

### 5.1 Buttons

Font: Inter 500, `--text-body`. Radius `--radius-md`. Padding `--space-3` vertical, `--space-5` horizontal (medium). Icon-to-label gap `--space-2`.

**Variants**

| Variant | Use | Limit |
|---|---|---|
| Primary | Review, Copy questions, Confirm in a modal | **One per view** |
| Secondary | Copy brief, Copy checklist, Try an example, Cancel | Any number |
| Ghost | Tertiary actions: Clear, Edit, Remove, theme toggle | Any number |
| Danger | Destructive confirmation only (Replace my edits, Clear all) | Only inside modals |

**Sizes**

| Size | Height | Padding (v / h) | Text |
|---|---|---|---|
| Small | 32px (touch: 44px hit area) | 4px / 12px | `--text-body-sm` |
| Medium (default) | 40px (touch: 44px) | 12px / 20px | `--text-body` |
| Large | 48px | 12px / 24px | `--text-body` (Home "Review" only) |

**States**

| State | Primary | Secondary | Ghost | Danger |
|---|---|---|---|---|
| Default | bg `--color-primary`, text `--color-on-primary`, `--shadow-sm` | bg `--color-surface`, 1px `--color-border-strong`, text `--color-secondary` | transparent, text `--color-primary` | bg `--color-error`, text `--color-surface` (light) / `--color-bg` (dark) |
| Hover | bg `--color-primary-hover` | bg `--color-surface-alt` | bg `--color-primary-subtle` | opacity 0.9 |
| Focus | Global focus ring | Global focus ring | Global focus ring | Global focus ring |
| Active | bg `--color-primary-active` | bg `--color-surface-alt`, border `--color-secondary` | bg `--color-primary-subtle`, text `--color-primary-hover` | opacity 0.8 |
| Disabled | bg `--color-surface-alt`, text `--color-text-muted`, no shadow | same | text `--color-text-muted` | same as Primary disabled |
| Loading | Spinner (16px, `currentColor`) + "Reviewing…" / "Copying…" | Spinner + text | Spinner + text | Spinner + text |
| Error | n/a (buttons do not have an error state; show the error in a toast or inline message) | | | |

Icon-only buttons: square, 40px (touch 44px), Ghost style, `aria-label` required, tooltip on hover and focus.

**Copy button feedback:** on success the label changes to "Copied" with a `check` icon for 2 seconds and a toast appears (5.7). The change is announced via the toast's live region.

### 5.2 Inputs

Applies to the single-line text input and the textarea.

Common spec: bg `--color-surface`, 1px `--color-border-strong`, radius `--radius-md`, padding `--space-3` `--space-4`, text `--text-body`, placeholder `--color-text-muted`. A visible `<label>` (Inter 500, `--text-label`) sits above; helper text (`--text-body-sm`, `--color-text-muted`) sits below. Placeholder text is never the only label.

| State | Style |
|---|---|
| Default | As above |
| Hover | Border `--color-text-muted` |
| Focus | Border 2px `--color-primary` plus global focus ring (the border thickening must not shift layout: use `box-shadow` inset or compensate padding) |
| Disabled | bg `--color-surface-alt`, text `--color-text-muted`, helper text explains why |
| Loading | Read-only with `aria-busy="true"`, bg `--color-surface-alt`, small spinner at the top-right corner of the field |
| Error | Border 2px `--color-error`, `circle-alert` icon + message in `--color-error` below, `aria-invalid="true"`, `aria-describedby` points to the message |

**Request textarea (M1)** (Home screen)
- Font: **Source Serif 4**, `--text-quote`, because this is the client's text.
- Min height 240px on desktop, 200px on mobile. Resizable vertically.
- Below the field, a row: character counter (JetBrains Mono, `--text-mono`, e.g. `1,284 / 8,000`) on the right; helper text on the left ("Paste one request. Your text stays in this browser.").
- The counter turns `--color-warning` with the text "Approaching the limit" at 90%, and `--color-error` with "Text will be cut off at 8,000 characters" at 100%. The 8,000 figure is a design default until PRD open question 5 is answered; keep it in one constant.
- Error messages (Flow D): empty ("Paste a project request to review."), too short ("This is very short. Paste the full request so the review has something to check.").

**Editable fields in the brief (M9, M12)**
- Appear as inline-editable text blocks. At rest: no border, `--color-surface` background, hover shows 1px `--color-border` and a pencil icon (`pencil`, 16px, `--color-text-muted`). On focus: standard input focus state. Edited fields show a small "Edited" caption (`--text-caption`, `--color-text-muted`).
- **Unresolved value:** the literal text `To be confirmed` in `--color-text-muted`, italic, with a 1px dashed `--color-warning-border` outline and `--color-warning-subtle` fill. When the user types, the dashed styling is removed. If the user clears the field, "To be confirmed" returns.

**Checkbox (M10)**
- 20px box, radius `--radius-sm`, 1px `--color-border-strong`. Hover: border `--color-primary`. Checked: bg `--color-primary`, check icon in `--color-on-primary`. Focus: global ring. Disabled: `--color-surface-alt`. The whole row label is clickable. Checked items also get a strikethrough **and** a "Done" screen-reader text so state is not color-only.

### 5.3 Badges and chips

Pill, `--radius-full`, padding `--space-1` `--space-2`, `--text-label`, icon 16px + `--space-1` gap.

| Badge | Fill | Text and icon | Border |
|---|---|---|---|
| Confirmed | `--color-success-subtle` | `--color-success` | 1px `--color-success-border` |
| Unclear | `--color-warning-subtle` | `--color-warning` | 1px `--color-warning-border` |
| Missing | `--color-error-subtle` | `--color-error` | 1px `--color-error-border` |
| Priority tiers | See section 2.5 | | |
| Count pill (tab) | `--color-surface-alt` | `--color-text` | none |
| Verified | `--color-success-subtle` | `--color-success`, `shield-check` icon | 1px `--color-success-border` |

Badges are not interactive. Static, no hover or focus states.

### 5.4 Cards

All cards: bg `--color-surface`, 1px `--color-border`, radius `--radius-lg`, padding `--space-4` (mobile) / `--space-5` (desktop), `--shadow-none`.

| State | Style |
|---|---|
| Default | As above |
| Hover (interactive cards only) | `--shadow-md`, border `--color-border-strong` |
| Focus | Global focus ring on the card |
| Selected | Bg `--color-primary-subtle`, 2px `--color-primary` border |
| Disabled | bg `--color-surface-alt`, text `--color-text-muted` |
| Loading | Skeleton: `--color-surface-alt` blocks with a 1.2s opacity pulse (static under reduced motion) |
| Error | 2px `--color-error` border, `--color-error-subtle` header strip with error text |

**Card types**

1. **Finding card** (M3, M4, M8): the main card.
   - Layout: top row has label badge (left) and category tag (e.g. "Scope", "Deadline"; `--text-caption`, `--color-text-muted`) on the right. Title (`--text-h4`) states the finding in the product's words ("Number of pages"). If Confirmed or Unclear, a **quote block** follows. Footer (Unclear and Missing only): one line of "Why this matters" in `--text-body-sm`.
   - Left border: 4px, label color, with the shape cue from section 2.5 (solid, dashed, dotted).
   - **Quote block:** Source Serif 4, `--text-quote`, bg `--color-surface-alt`, radius `--radius-md`, padding `--space-3`, preceded by typographic quote marks “ ”. A "Locate in request" ghost button (`crosshair` icon) is shown for keyboard users. Clicking the card or the button selects the finding and highlights its phrase (section 5.5).
   - Missing cards have no quote block; show the text "Nothing in the request settles this." in `--color-text-muted`.
   - The card is a single `button`-like control (`role="button"`, `tabindex="0"`, Enter and Space select). Selected state per the table above.

2. **Summary card** (Flow A step 5): three count tiles (Confirmed, Unclear, Missing). Each tile: badge, count in `--text-h2` JetBrains Mono, label. Beside them, the Verified indicator ("All N quotes verified against your text") using the Verified badge. If the evidence guard dropped any item: a neutral line below ("N findings were removed because their quote could not be matched to your text."), icon `info`, `--color-text-muted`. Never hide this.

3. **Brief field card** (M9): label (Inter 500, `--text-label`), then the editable value (5.2). Confirmed fields show a small Confirmed badge and a "Locate" link; unresolved fields show the dashed "To be confirmed" style.

4. **Question card** (M11): priority badge, the question text (editable, Inter `--text-body`), a "Why we ask" line (`--text-body-sm`, muted, tied to the finding that triggered it), a checkbox to include in copy, and a ghost "Remove" icon button.

5. **Notice card / inline banner** (M13): 1px border, radius `--radius-md`, icon + text. Variants: `info` (`--color-primary-subtle` fill, `--color-primary` icon), `warning` (`--color-warning-subtle`), `error` (`--color-error-subtle`), `success` (`--color-success-subtle`). Text always `--color-text`.

### 5.5 Original-request panel and highlights (M2, M8)

- Container: card style, content in Source Serif 4 `--text-quote`, `white-space: pre-wrap`, never altered, never auto-corrected. Read-only on the review screen.
- Rendered as plain text with `<mark>` elements around matched spans. **Always escape the text**; never insert it as HTML.

| Highlight | Style |
|---|---|
| Confirmed | bg `--color-success-subtle`, 2px **solid** underline `--color-success`, radius `--radius-sm` |
| Unclear | bg `--color-warning-subtle`, 2px **dashed** underline `--color-warning`, radius `--radius-sm` |
| Hover | Underline thickens to 3px; the linked finding card shows hover state |
| Focus | Global focus ring (marks are `tabindex="0"`, `role="button"`) |
| Selected | 2px `--color-focus` outline, offset 1px, plus background `--color-primary-subtle`; the linked finding card shows Selected |
| Overlapping spans | Outer span keeps its color; inner span is shown with the underline only |

Selecting a finding scrolls the matching phrase into view (smooth, `--duration-base`, instant under reduced motion). Selecting a highlighted phrase selects its finding card and scrolls to it. Only one selection at a time. `Escape` clears the selection.

Each `<mark>` has `aria-label="Confirmed: <finding title>"` (or "Unclear: ..."), and the panel header explains the legend: solid underline = Confirmed, dashed underline = Unclear.

### 5.6 Navbar

Sticky, height 56px, bg `--color-surface`, bottom border 1px `--color-border`, `--shadow-sm`, `--z-sticky`. Content max width 1200px.

| Area | Content |
|---|---|
| Left | Wordmark "BriefReady" (Inter 700, `--text-h4`, `--color-text`); a link back to Home. No logo image required |
| Right | Privacy pill ("Stays in your browser", `lock` icon, secondary outline style, hides the text below 640px and keeps the icon with `aria-label`), theme toggle (ghost icon button, `sun` / `moon`) |

There are no accounts, no menus and no search. The navbar must not contain primary buttons.

| State | Style |
|---|---|
| Wordmark link: hover | Underline |
| Wordmark link: focus | Global focus ring |
| Theme toggle | Standard ghost icon button states; `aria-pressed` reflects dark mode |
| Privacy pill | Static; click opens the privacy modal (5.8) |

**Tabs (Review screen, M9 to M12):** the in-page navigation for the right panel.
- Tablist with four tabs: **Findings**, **Brief**, **Checklist**, **Questions**. Each shows a count pill where useful (Findings: total; Checklist: open items; Questions: selected count).
- Track: `--color-surface-alt`, radius `--radius-full`, padding `--space-1`. Tab: padding `--space-2` `--space-4`, `--text-label`.

| State | Style |
|---|---|
| Default | Text `--color-text-muted`, transparent |
| Hover | Text `--color-text`, bg `--color-surface` at 60% |
| Focus | Global focus ring (inside the track, inset 2px) |
| Selected | bg `--color-surface`, text `--color-primary`, `--shadow-sm`, `aria-selected="true"` |
| Disabled | Not used. If a tab has no content, show its empty state instead |
| Loading | Tab content shows skeletons; the tab label stays active |

Keyboard: Left and Right arrow keys move between tabs, Home and End jump to first and last, Enter/Space activates (manual activation).

### 5.7 Toasts

Position: bottom center on mobile, bottom right on desktop, `--space-4` from the edges, max width 420px, `--z-toast`. bg `--color-surface`, 1px `--color-border`, 4px left border in the variant color, radius `--radius-md`, `--shadow-md`, padding `--space-3` `--space-4`. Icon 20px + message (`--text-body-sm`) + optional action + close icon button.

| Variant | Icon | Left border | Use |
|---|---|---|---|
| Success | `check-circle-2` | `--color-success` | "Questions copied" |
| Info | `info` | `--color-primary` | "Example loaded" |
| Warning | `triangle-alert` | `--color-warning` | "Text was cut at 8,000 characters" |
| Error | `circle-alert` | `--color-error` | "Could not copy. Select the text and copy manually." |

| State | Behaviour |
|---|---|
| Default | Slides up 8px and fades in over `--duration-base` |
| Hover | Auto-dismiss timer pauses |
| Focus | Global focus ring on the close button and action |
| Disabled | n/a |
| Loading | A toast is never used for loading; use button loading states |
| Error | Error variant; stays until dismissed |

Auto-dismiss after 4 seconds (success, info) or 8 seconds (warning). Error toasts do not auto-dismiss. Container is `role="status"` with `aria-live="polite"` (errors use `role="alert"`). Maximum 3 visible; newest at the bottom. Never place essential information only in a toast.

### 5.8 Modals

Backdrop `--color-overlay`. Dialog: bg `--color-surface`, radius `--radius-xl`, `--shadow-lg`, width 480px max (92vw on mobile), padding `--space-6`, `--z-modal`. Title `--text-h3`; body `--text-body`; footer with actions right-aligned (Cancel Secondary on the left of the confirm action). On mobile, modals become **bottom sheets**: full width, top corners `--radius-xl`, slide up over `--duration-slow`.

| State | Behaviour |
|---|---|
| Default | Opens with fade + 8px rise over `--duration-slow`. Focus moves to the dialog heading (or first control). Page behind is inert |
| Hover / Focus | Buttons and close icon follow button rules. Focus is **trapped** inside |
| Disabled | The confirm button is disabled only if a required choice is not made |
| Loading | Confirm button shows its loading state; Cancel and Escape stay available unless the action cannot be undone |
| Error | Inline error banner at the top of the dialog body; dialog stays open |

Rules: `role="dialog"` (or `alertdialog` for destructive), `aria-modal="true"`, `aria-labelledby` the title, `aria-describedby` the body. `Escape` and the close button cancel. Clicking the backdrop cancels only for non-destructive modals. When closed, focus returns to the element that opened it.

**Modals used in the MVP**
1. **Replace edits?** (Flow D, re-run): title "Replace your edits?", body "Reviewing again will replace the brief, checklist and questions you have edited. Your original request is kept.", actions: Secondary "Keep my edits", Danger "Replace and review again". `alertdialog`.
2. **Privacy and how labels work** (M13): title "Your text stays here", body explains browser-only processing, no storage, and that labels are suggestions to check. Single Primary "Got it". Also available from the navbar privacy pill.

### 5.9 Tables

Used for the **Missing decisions overview** (M7) on the Findings tab and for any tabular summary. Not used for page layout.

- Container: 1px `--color-border`, radius `--radius-md`, overflow hidden; wrap in `overflow-x: auto` with `tabindex="0"` and an accessible name on narrow screens.
- Header row: bg `--color-surface-alt`, text `--text-label` in `--color-text`, `scope="col"`, sticky top inside its container.
- Cells: padding `--space-3` `--space-4`, `--text-body-sm`, bottom border 1px `--color-border`. Row height at least 48px.
- Columns for the Missing decisions table: **Decision** (text), **Status** (badge), **Why it matters** (text), **Question** (link that jumps to the related question card).
- Use a real `<table>` with `<caption>` (can be visually hidden). Never use color alone in a cell.

| State | Style |
|---|---|
| Default | bg `--color-surface` |
| Hover (rows with actions) | bg `--color-surface-alt` |
| Focus | Global focus ring on the focusable cell contents; rows are not focusable unless clickable |
| Selected row | bg `--color-primary-subtle`, 2px `--color-primary` left border |
| Disabled row | text `--color-text-muted` |
| Loading | 5 skeleton rows |
| Error | `--color-error-subtle` banner above the table; rows stay visible if data exists |
| Empty | Single spanning cell with an empty-state message |

**Below 640px**, tables reflow to stacked "label: value" cards (one card per row) instead of scrolling horizontally.

### 5.10 Spinner, skeleton and empty state

- **Spinner:** 16px or 20px, 2px stroke ring in `currentColor`, quarter arc, 0.8s rotation (replaced by "Working…" under reduced motion).
- **Skeleton:** `--color-surface-alt` rounded blocks, 1.2s opacity pulse. Keep the final layout dimensions to avoid shift.
- **Empty state:** centered, 48px Lucide icon in `--color-text-muted`, `--text-h3` title, `--text-body` description (max 48ch), and at most one action button.

---

## 6. Page layouts (every screen in PRD.md)

Global: page bg `--color-bg`; content centered, max width 1200px; navbar on every screen; footer with the honesty note ("Labels are suggestions for you to check. They are not a substitute for confirming with your client.", `--text-body-sm`, `--color-text-muted`) on every screen. The footer is not sticky.

The PRD's screens map as follows.

| ID | Screen | PRD source |
|---|---|---|
| S1 | Home / Input | Flow A steps 1 to 3, Flow C, M1, M13 |
| S2 | Review: Findings tab | Flow A steps 4 to 7, M2 to M8 |
| S3 | Review: Brief tab | Flow A step 8, Flow B step 1, M9, M12 |
| S4 | Review: Checklist tab | Flow B step 2, M10, M12 |
| S5 | Review: Questions tab | Flow A step 9, Flow B steps 3 to 5, M11, M12 |
| S6 | Edge-case states | Flow D |
| S7 | Modals and notices | Flow D (re-run), M13 |

### S1. Home / Input

Purpose: get one pasted request in, or load an example. One primary action.

```
Desktop (>= 1024px)
+----------------------------------------------------------------+
| BriefReady                         [lock Stays in your browser] [moon] |  navbar 56px
+----------------------------------------------------------------+
|                                                                |
|                  Paste a vague client request.                 |  display, centered
|        Get a brief that shows what was confirmed, what is      |  body-lg, muted, max 60ch
|        unclear or missing, and the questions to send.          |
|                                                                |
|        Client's request                                        |  label
|        +------------------------------------------------+      |
|        |  (textarea, Source Serif 4, min 240px)         |      |  720px column
|        |                                                |      |
|        +------------------------------------------------+      |
|        Your text stays in this browser.        0 / 8,000       |  helper + counter
|                                                                |
|        [ Review request ]  (Primary, Large)  [ Try an example ] |  buttons
|                                                                |
|   ---------------------------------------------------------    |
|   [info] Labels are suggestions for you to check.              |  notice card (info)
+----------------------------------------------------------------+
| Footer honesty note                                            |
+----------------------------------------------------------------+
```

- Spacing: hero top `--space-16`, headline to input `--space-8`, input to buttons `--space-6`.
- **Review request** is Primary Large and is always enabled. If the textarea is empty or too short, pressing it shows the inline error (a disabled button with no explanation fails accessibility). On press with valid text it shows its Loading state ("Reviewing…") then navigates to S2.
- **Try an example:** Secondary, fills the textarea with a sample vague request (for example "Build a modern website quickly.") and shows an Info toast "Example loaded. Press Review request." It does not auto-run.
- Mobile (below 640px): headline `--text-display` at mobile size, buttons stacked full width (Primary first), counter below the textarea.
- States: textarea per 5.2; counter warning at 90% and error at 100%; errors for empty and too-short input appear under the field.

### S2. Review: Findings tab

Purpose: verify. The original request on the left, findings on the right. This is the product's main screen.

```
Desktop (>= 1024px), two panels, 5/12 and 7/12 columns, gap --space-8
+----------------------------------------------------------------+
| navbar                                                         |
+----------------------------------------------------------------+
| Review                                    [ New request ] (ghost)|  h1 + action
| +-----------------------------+ +-----------------------------+ |
| | ORIGINAL REQUEST            | | Summary card                | |
| | legend: __ Confirmed        | |  [Confirmed 3][Unclear 2]   | |
| |         .. Unclear          | |  [Missing 6]                | |
| | (Source Serif 4 text with   | |  [shield] All 5 quotes      | |
| |  highlighted spans)         | |  verified against your text | |
| |                             | | [Findings][Brief][Checklist] | |
| |  sticky, scrolls            | |            [Questions]      | |
| |  independently              | | -- Confirmed (3) ---------- | |
| |                             | | finding card ...            | |
| |                             | | -- Unclear (2) ------------ | |
| |                             | | finding card ...            | |
| |                             | | -- Missing (6) ------------ | |
| |                             | | Missing decisions table     | |
| +-----------------------------+ +-----------------------------+ |
+----------------------------------------------------------------+
```

- Left panel: sticky under the navbar (`top: 56px + --space-4`), max height `calc(100vh - 56px - --space-8)`, scrolls on its own. Header "Original request" (`--text-h4`) with the highlight legend. The text is read-only and exactly as pasted.
- Right panel: summary card first, then the tab bar (sticky below the navbar), then the tab content. Findings are grouped by label in the order **Confirmed, Unclear, Missing** (PRD Flow A step 6), each group with a heading (`--text-h3`) and a count. Within a group, findings follow the order of their first appearance in the request.
- Missing group: finding cards (no quote) followed by the Missing decisions table (5.9) which gives the overview of all unsettled decisions in one place.
- Vague-term flags (M6) appear as Unclear findings with the vague word as the quote, plus a "Vague term" category tag. Hedged details downgraded from Confirmed (for example "about 5 pages") show a "Hedged" category tag.
- Tablet (768 to 1023px): panels stack. Original request first, collapsed to 8 lines with a "Show full request" ghost button; on selecting a finding the panel expands and scrolls to the phrase.
- Mobile (below 768px): the Original request becomes a collapsible card at the top (collapsed by default, 6 lines, "Show full request"). Selecting a finding opens the original request as a **bottom sheet** with the phrase highlighted and the selected finding's title pinned at its top; the sheet closes with a close button or `Escape`. Tabs become a horizontally scrollable segmented control with 44px touch targets.
- Loading (right after pressing Review): the right panel shows skeleton cards; the left panel is already visible with the pasted text (no highlights yet). The Summary card shows skeleton tiles.
- Error: if analysis fails, show an error banner in the right panel ("We could not review this text. Your text is unchanged. Try again.") with a Secondary "Try again" button.
- Focus management: after Review, focus moves to the screen's `h1`. `aria-live="polite"` region announces "Review ready: 3 confirmed, 2 unclear, 6 missing."

### S3. Review: Brief tab

Purpose: the editable draft brief, built only from Confirmed points.

```
Right panel, Brief tab
+---------------------------------------------+
| [Findings][Brief][Checklist][Questions]     |
| Draft brief                [Copy brief] (Secondary) |
| Built only from what the client confirmed.  |
| +-----------------------------------------+ |
| | Deliverable          [Confirmed] Locate | |
| | Website  (editable)                     | |
| +-----------------------------------------+ |
| | Number of pages      [Confirmed] Locate | |
| | 5 pages                                 | |
| +-----------------------------------------+ |
| | Style                                   | |
| | To be confirmed   (dashed, warning tint)| |
| +-----------------------------------------+ |
| | Deadline  /  Budget  /  Content owner...| |
+---------------------------------------------+
```

- Intro line (`--text-body-sm`, muted): "Built only from what the client confirmed. Everything else reads To be confirmed."
- Fields are in a single column of Brief field cards (5.4), in this order (PRD M7 decision list): Deliverable, Size or scope, Features, Deadline, Budget, Content owner, Design direction, Technology, Hosting, Revisions, Definition of done, plus any Confirmed items (responsibilities, constraints, exclusions) found in the request.
- Confirmed fields: value pre-filled, Confirmed badge, "Locate" ghost link that selects the finding and (on desktop) highlights the phrase in the left panel.
- Unresolved fields: the dashed **To be confirmed** style (5.2). Per PRD open question 2, the default is the literal text only. If the team decides to show the client's wording, add it as `--text-caption` muted text *under* the field ("Client wrote: “quickly”"), never inside the editable value, so copied text stays clean.
- **Copy brief** (Secondary, top right of the panel): copies plain text with every field as `Label: value`. On success: button shows "Copied" for 2s plus a Success toast. If the clipboard fails: Error toast.
- Mobile: the Copy button moves under the intro line, full width.

### S4. Review: Checklist tab

Purpose: deliverables checklist from confirmed deliverables, scope and features.

```
+---------------------------------------------+
| Deliverables checklist     [Copy checklist] |
| 3 of 5 open                                  |
| [ ] Website (5 pages)               [edit][x]|
| [ ] Photos supplied by client       [edit][x]|
| [ ] Style direction  To be confirmed [edit][x]|
|  ...                                         |
| [ + Add item ]                               |
+---------------------------------------------+
```

- Each row: checkbox (5.2), text (editable inline), a Confirmed badge or a "To be confirmed" chip (dashed warning style), edit icon button, remove icon button (`x`, `aria-label="Remove <item>"`). Rows are separated by 1px `--color-border`; row min height 48px.
- Items derived from Confirmed points are grouped first ("Confirmed deliverables"), followed by "To be confirmed" items.
- Ticking an item: strikethrough + muted text, the "open items" counter updates (`aria-live="polite"`).
- **Add item:** Ghost button with `plus` icon at the bottom; adds an empty editable row and moves focus into it.
- **Remove:** removes immediately and shows an Info toast with an "Undo" action (8 seconds). No confirmation modal.
- **Copy checklist:** plain text, `[ ]` / `[x]` per line.
- Empty: empty state ("No deliverables were confirmed. Add items, or answer the questions to confirm them.") with the "Add item" button.

### S5. Review: Questions tab

Purpose: the prioritised questions to send to the client.

```
+---------------------------------------------+
| Questions for your client                   |
| 6 selected of 8        [Copy questions] (Primary) |
| ASK FIRST                                   |
| +-----------------------------------------+ |
| | [x] [Ask first] What is the deadline... | |
| |     Why we ask: "quickly" is unclear [x]| |
| ASK NEXT  ...    CAN WAIT  ...              |
+---------------------------------------------+
```

- **This is the only view where the screen's one Primary button is "Copy questions"** (Flow B step 4).
- Group headings (`--text-caption`, uppercase, `--color-text-muted`): "Ask first", "Ask next", "Can wait", with counts. One question per topic (PRD M11).
- Each question is a Question card (5.4): checkbox (selected by default for Ask first and Ask next, unselected for Can wait), priority badge, editable question text, "Why we ask" line, remove icon button.
- Counter ("6 selected of 8") is `aria-live="polite"`.
- **Copy questions** copies only selected questions as a numbered plain-text message with a short greeting line ("Hi, a few questions before I start:") that remains editable in an editable preview above the list. Success: button shows "Copied", Success toast. If nothing is selected: the button is disabled and helper text says "Select at least one question to copy."
- Mobile: the Copy button is sticky at the bottom of the viewport (bar: `--color-surface`, top border, `--shadow-md`, safe-area padding).
- Empty (the request is very detailed and nothing is missing): empty state "Nothing important is missing. You can start work, or check the Brief tab once more." (Flow D: say so plainly.)

### S6. Edge-case states (Flow D)

| Case | Where | Presentation |
|---|---|---|
| Empty or very short input | S1 | Error state on the textarea (5.2) with the messages in S1. No navigation to S2 |
| Very detailed request | S2 | Info notice at the top of the right panel: "This request is detailed. Most points are confirmed and little is missing." The Missing group shows its short list; never pad it |
| Nothing recognisable | S2 | Info notice: "We found no stated details to confirm." Findings tab shows the Missing decisions table with all standard items; Brief tab has every field as To be confirmed; Questions tab shows the standard questions |
| Very long input | S1 and S2 | Counter reaches the error state at 100%. After Review, a Warning notice at the top of the right panel: "Your text was longer than 8,000 characters. Only the first 8,000 were reviewed." The original panel marks the cut with a dashed divider labelled "Not reviewed" |
| Re-run with unsaved edits | S2 | Opens modal "Replace your edits?" (S7) |
| Copy fails | Any tab | Error toast (5.7) with the instruction to select and copy manually; the content is shown in a read-only selectable text area in a modal fallback |
| Analysis error | S2 | Error banner with "Try again" (see S2) |

### S7. Modals and notices (M13)

- **Persistent notices:** (a) the privacy pill in the navbar; (b) the helper line under the textarea; (c) the footer honesty note; (d) a dismissible info notice at the top of the Findings tab on first review ("Labels are suggestions. Check each one against the client's words." with a "Got it" ghost button, dismissed for the current session only).
- **Modals:** "Replace your edits?" and "Your text stays here" per 5.8.

---

## 7. Accessibility rules

Target: **WCAG 2.2 Level AA** (this resolves PRD open question 7 as the default; confirm with the team).

### 7.1 Color and contrast
1. Body and UI text: at least **4.5:1**. Large text (24px, or 18.66px bold) and meaningful UI edges, icons and focus rings: at least **3:1**. Only the pairs in section 2.4 may be used.
2. Never use color as the only signal. Labels use text + icon + line style; highlights use underline style; the checked state uses a check mark and strikethrough; errors use an icon and message.
3. Support forced colors / high contrast mode: borders must remain (use `border`, not only `box-shadow`, for control edges) and icons use `currentColor`.
4. Both themes must meet the same rules. Test every screen in light and dark.

### 7.2 Focus
1. Every interactive element has a visible focus indicator: **2px solid `--color-focus`, 2px offset** (`:focus-visible`). On elements with overflow hidden (table cells, tab track), use an inset 2px ring.
2. Never use `outline: none` without an equal replacement.
3. Focus order follows visual order. No positive `tabindex` values.
4. A focused element is never fully hidden behind a sticky bar (use `scroll-padding-top: 72px`).
5. On route or screen change (Home to Review), move focus to the new `h1`. On modal open, move focus inside; on close, return focus to the trigger.

### 7.3 Keyboard navigation

| Context | Keys |
|---|---|
| Global | `Tab` / `Shift+Tab` move through controls. A "Skip to main content" link is the first focusable element (visible on focus) |
| Buttons | `Enter` and `Space` activate |
| Tabs | `Left` / `Right` move between tabs, `Home` / `End` first and last, `Enter` / `Space` activates the focused tab. The tab panel is reachable with `Tab` |
| Finding cards | `Enter` or `Space` selects and highlights the phrase |
| Highlighted phrases (`<mark>`) | Focusable; `Enter` or `Space` selects the linked finding; `Escape` clears selection |
| Checkboxes | `Space` toggles |
| Modals and sheets | `Tab` is trapped inside; `Escape` closes (except where specified); focus returns to the trigger |
| Toasts | Close and action buttons are reachable by `Tab`; toasts never take focus automatically |
| Editable fields | `Tab` enters and leaves. Edits apply as the user types; `Escape` simply returns focus to the field's card |

Every action available by pointer must be available by keyboard. Click-to-highlight must work from the keyboard in both directions (finding to phrase and phrase to finding).

### 7.4 Structure and semantics
1. One `h1` per screen; headings in order without skipping levels. Use landmarks: `header`, `nav` (tabs use `role="tablist"`), `main`, `aside` for the original panel, `footer`.
2. All form controls have visible labels linked by `for`/`id`. Helper and error text linked with `aria-describedby`. Invalid fields set `aria-invalid="true"`.
3. Dynamic updates announce through live regions: review result count (`polite`), copy success (`polite`), errors (`assertive` only for blocking errors).
4. Icon-only controls have `aria-label`. Decorative icons are `aria-hidden`.
5. Badges and status text are real text, not images. The "Verified" indicator is real text.
6. The original-request panel is `role="region"` with `aria-label="Original request"`. Each highlight has an accessible name including its label.
7. Set `lang="en"` on the page (English-first MVP). If the pasted text is in another language, set `lang` on the original panel when known.

### 7.5 Touch, zoom and motion
1. Touch targets at least **44 x 44px** on coarse pointers; at least 24 x 24px (with spacing) on desktop in all cases, 40px by default.
2. The layout must work at **200% zoom** and with **400% text spacing and reflow at 320 CSS px width** without horizontal scroll (except inside tables, which reflow below 640px anyway).
3. Respect `prefers-reduced-motion` (section 4.6). Respect `prefers-color-scheme`.
4. Do not disable zooming (`user-scalable=no` is forbidden). Text uses `rem`.
5. No content is time-limited except toasts, which pause on hover and focus, and which duplicate information available elsewhere.

### 7.6 Testing checklist (run before each submission)
- [ ] Tab through every screen using only the keyboard; every control is reachable, focus is always visible, no traps except modals.
- [ ] Complete Flow A and Flow B with the keyboard only.
- [ ] Run axe or Lighthouse accessibility on S1 to S5 in light and dark; zero critical issues.
- [ ] Check with a screen reader (NVDA or VoiceOver): result announcement, tab names, highlight labels, copy confirmation.
- [ ] Zoom to 200% and check at 360px width.
- [ ] Verify no information depends on color alone (grayscale screenshot test).
- [ ] Confirm all text/background pairs against section 2.4.

---

## 8. Do and don't (quick reference for builders)

| Do | Don't |
|---|---|
| Use tokens by name | Type raw HEX, px values outside the scales, or new font names |
| Set client words in Source Serif 4 | Set client words in Inter, or product text in the serif |
| Show label as icon + text + line style | Show status by color only |
| Use the literal "To be confirmed" with the dashed style | Fill unresolved fields with guesses, placeholders like "TBD" or "N/A" |
| One Primary button per view | Two competing Primary buttons |
| Keep the original text exactly as pasted | Trim, fix typos or reformat the original text |
| Escape all pasted text | Render pasted text as HTML |
| Explain disabled states with helper text | Leave a disabled button without a reason |
| Use success, warning, error for Confirmed, Unclear, Missing and for system feedback only | Use them for decoration or branding |
| Self-host fonts and icons | Load fonts or scripts from third-party CDNs |
| Add new tokens to this file first, with a contrast check | Introduce a new color, size or shadow in a component |

---

## 9. Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 10 Dec 2026 | Initial design system for Round 2 (M1 to M13 plus V2 compatibility) |

### Decisions made here that need team confirmation
1. **Input character limit** is set to 8,000 as a design default (PRD open question 5).
2. **Accessibility target** is WCAG 2.2 AA (PRD open question 7).
3. **"To be confirmed" in the brief** defaults to the literal text only, with optional "Client wrote" caption below (PRD open question 2).
4. **Theme toggle** is session-only and stores nothing, following the PRD's "stores nothing" rule.
5. **Fonts and icons** (Inter, Source Serif 4, JetBrains Mono, Lucide) are open-source; list them in the tool and library disclosure required by the event rules.
