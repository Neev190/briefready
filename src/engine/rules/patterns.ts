/**
 * patterns.ts — regex patterns for phrase extraction.
 *
 * Each entry maps a Category to a list of patterns. The entry also names the
 * decision type the extracted phrase settles, so one category can inform
 * different decisions (technology_constraint → technology OR hosting;
 * feature → features, revisions, definition_of_done or design_direction).
 *
 * Rules:
 * - Patterns must only match phrases the client actually wrote; never invent context.
 * - Keep patterns broad enough to catch common phrasing, but narrow enough to avoid
 *   matching unrelated text (e.g. do not match "page" in "home page" as a size).
 * - Context-word patterns (must use / built with / prefer) must be followed by a
 *   known technology name, otherwise they harvest junk like "prefer something".
 * - Each group has a one-line comment explaining what phrasing it targets.
 */

import type { Category, DecisionTypeId } from "../types";

export interface PatternEntry {
  /** The category this pattern extracts. */
  category: Category;
  /**
   * The decision type this pattern group settles. classify.ts copies it onto
   * every candidate it extracts, so the group — not the category — decides
   * which brief field and question the finding feeds.
   */
  decision_type_id: DecisionTypeId;
  /** Display label shown in FindingCard. */
  label: string;
  /** Regex patterns. Must have the 'g' flag. */
  patterns: RegExp[];
}

// Shared noun lists (kept in sync across groups — see comment on each group).
const PRODUCT_NOUNS =
  "website|web\\s*site|web\\s*app|mobile\\s*app|app(?:lication)?|landing\\s*page|e[-\\s]?commerce|online\\s*store|shop|store|portfolio|blog|platform|system|dashboard|tool|plugin";
const DESIGN_NOUNS =
  "logo|brand(?:ing)?|brand\\s+identity|identity|brochure|flyer|poster|packaging|illustrations?|pitch\\s*deck|presentation|business\\s+cards?";

// ---------------------------------------------------------------------------
// Deliverable patterns — what is being built (websites, apps, design, copy,
// video; PRD open question 4 names these as the sample request types)
// ---------------------------------------------------------------------------
const deliverablePatterns: PatternEntry = {
  category: "deliverable",
  decision_type_id: "deliverable",
  label: "Deliverable",
  patterns: [
    // "build a website", "create me an app", "make us a site", "design a logo"
    // The optional slot accepts: a/an/our/my/the/me/us/for me/for us/for our
    new RegExp(
      `\\b(?:build|create|make|design|develop|revamp|redesign|set\\s+up|launch)\\s+(?:(?:me|us)\\s+)?(?:an?\\s+|our\\s+|my\\s+|the\\s+|for\\s+(?:me|us|our)\\s+)?(?:${PRODUCT_NOUNS}|${DESIGN_NOUNS})\\b`,
      "gi"
    ),
    // "need a website / app / logo", "need me a website"
    new RegExp(
      `\\b(?:need|want|looking\\s+for|require(?:s)?)\\s+(?:(?:me|us)\\s+)?(?:an?\\s+|some\\s+)?(?:${PRODUCT_NOUNS}|${DESIGN_NOUNS})\\b`,
      "gi"
    ),
    // copywriting deliverables: "write the copy for", "sales copy", "blog posts".
    // "product descriptions" is NOT a deliverable noun — inside a sentence
    // like "I will provide the photos and product descriptions" it mislabels
    // a responsibility statement as a deliverable. Responsibility nouns cover it.
    /\b(?:write|draft|rewrite|copywrit\w*)\s+(?:the\s+|some\s+|all\s+)?(?:copy|content|text)\s+(?:for|of)\b/gi,
    /\b(?:copywriting|sales\s+copy|landing\s+page\s+copy|blog\s+posts?|case\s+stud(?:y|ies))\b/gi,
    // video deliverables: "2-minute explainer video", "edit our footage"
    /\b(?:explainer\s+video|promo(?:tional)?\s+video|brand\s+video|training\s+video|highlight\s+video|video\s+edits?|edit(?:ing)?\s+(?:our|the|some)\s+footage|motion\s+graphics)\b/gi,
    /\b\d+(?:[-\s]minute|-second)\s+video\b/gi,
    // app platforms: "an iOS app", "an Android app", "a mobile game"
    /\b(?:ios|android|iphone|ipad)\s+app\b/gi,
    /\bmobile\s+game\b/gi,
    // "a WordPress site", "a Shopify store"
    /\b(?:wordpress|shopify|wix|squarespace|webflow|ghost)\s+(?:site|website|store|shop|page|blog)\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Feature patterns — specific functionality requested
// ---------------------------------------------------------------------------
const featurePatterns: PatternEntry = {
  category: "feature",
  decision_type_id: "features",
  label: "Feature",
  patterns: [
    // commerce and booking flows
    /\b(?:contact\s+form|booking\s+(?:system|page|form)|appointment\s+(?:booking|scheduling|reminders?)|online\s+(?:booking|payment|shop(?:ping)?)|payment\s+(?:gateway|integration|processing)|checkout|cart|shopping\s+cart|product\s+catalog(?:ue)?|inventory)\b/gi,
    // media and page sections — bare "video" is deliberately excluded: it
    // matched the word inside "explainer video" and produced a junk feature.
    /\b(?:photo\s+gallery|image\s+gallery|gallery|portfolio\s+section|slider|carousel|hero\s+(?:image|video|section)|video\s+background|embed(?:ded)?\s+(?:video|map)|google\s+maps?|location\s+map|testimonials?\s+section|reviews?\s+section)\b/gi,
    // accounts, CMS, dashboards
    /\b(?:cms|content\s+management|admin\s+(?:panel|area|dashboard)|user\s+(?:accounts?|login|registration|profiles?)|login\s+(?:page|system)|member(?:ship)?(?:\s+area)?|dashboard|push\s+notifications?|email\s+notifications?)\b/gi,
    // content, social, search, analytics, SEO
    /\b(?:newsletter|email\s+(?:signup|subscription|opt[-\s]?in)|blog\s+section|social\s+media\s+(?:links?|icons?|feed|integration)|live\s+chat|search\s+(?:bar|function(?:ality)?)|faq|google\s+analytics|analytics\s+integration|seo(?:\s+setup)?|file\s+uploads?)\b/gi,
    // multilingual support
    /\b(?:multi(?:lingual|language|\s*language)|translation|bilingual|language\s+switcher)\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Scope quantity patterns — counts of pages, screens, sections, words, videos
// ---------------------------------------------------------------------------
const scopeQuantityPatterns: PatternEntry = {
  category: "scope_quantity",
  decision_type_id: "size",
  label: "Size",
  patterns: [
    // "5-page website", "8 screens", "600 words", "2-minute video" (word/minute
    // counts included: copywriting and video requests state size this way)
    /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|fifty|hundred)\s*[-–]?\s*(?:page|screen|section|tab|mockup|concept|post|article|word|minute|second|product)s?\b/gi,
    // ranges: "10-15 pages", "800-1000 words"
    /\b\d+\s*[-–]\s*\d+\s*(?:page|screen|section|word|minute)s?\b/gi,
    // "a one-page site", "a single page"
    /\b(?:single[-\s]page|one[-\s]page|1[-\s]page)\b/gi,
    // "about 5 pages", "around 10 screens" — captured with the hedge word so
    // hedges.ts can downgrade the finding to Unclear with flag 'hedged'
    /\b(?:about|around|roughly|approximately|maybe|perhaps|up\s+to)\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:page|screen|section|word)s?\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Date patterns — deadlines and launch dates.
// Relative wording ("ASAP", "by Friday") is extracted but left Unclear on
// purpose: the reference date is unknown (PRD open question 3).
// ---------------------------------------------------------------------------
const MONTHS =
  "january|february|march|april|may|june|july|august|september|october|november|december";
const MONTH_ABBR =
  "jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec";

const datePatterns: PatternEntry = {
  category: "date",
  decision_type_id: "deadline",
  label: "Deadline",
  patterns: [
    // "by December", "by end of February", "by the end of March", "before April", "by mid-June"
    new RegExp(
      `\\b(?:by|before)\\s+(?:the\\s+)?(?:end\\s+of\\s+|mid[-\\s]?)?(?:${MONTHS})\\b`,
      "gi"
    ),
    // "by 25 December", "by Dec 25", "by the 15th of March"
    new RegExp(
      `\\bby\\s+(?:the\\s+)?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTHS}|${MONTH_ABBR})\\b`,
      "gi"
    ),
    // relative weekday deadlines — always Unclear (unknown reference date)
    /\b(?:by|before|until)\s+(?:next\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
    // "in 2 weeks", "within a month", "in 3 months"
    /\b(?:in|within)\s+(?:a|an|one|two|three|four|\d+)\s+(?:week|month|day)s?\b/gi,
    // vague urgency — flagged as vague terms by hedges.ts
    /\b(?:asap|a\.s\.a\.p\.?|as\s+soon\s+as\s+possible|urgently|immediately|right\s+away)\b/gi,
    // month-year and quarters: "January 2027", "Q1 2027"
    new RegExp(`\\b(?:Q[1-4]|${MONTHS}|${MONTH_ABBR})\\s+20\\d{2}\\b`, "gi"),
    // numeric dates: "25/12/2027", "2027-12-25"
    /\b\d{1,2}[\/\-]\d{1,2}[\/\-](?:20)?\d{2}\b/g,
  ],
};

// ---------------------------------------------------------------------------
// Budget patterns — monetary values. A currency mark is always required so a
// bare page count can never be read as money (HANDOFF mistake #2).
// ---------------------------------------------------------------------------
const budgetPatterns: PatternEntry = {
  category: "budget",
  decision_type_id: "budget",
  label: "Budget",
  patterns: [
    // "£2,000", "$500", "€1500", "₹60,000", "USD 2000", "Rs. 2,000", "INR 20k"
    /(?:£|€|\$|₹|USD|GBP|EUR|AUD|CAD|INR|Rs\.?)\s*[\d,]+(?:\.\d{1,2})?(?:\s*k)?\b/gi,
    // "2000 pounds", "500 dollars", "3k budget"
    /\b[\d,]+(?:\.\d{1,2})?\s*(?:k\s*)?(?:pounds?|dollars?|euros?|rupees?|aud|cad|usd|gbp|eur|inr)\b/gi,
    /\b\d+(?:\.\d+)?k\s+(?:pounds?|dollars?|euros?|rupees?|budget)\b/gi,
    // "a budget of", "my budget is", "can spend up to"
    /\b(?:budget\s+(?:of|is|around|about)|my\s+budget|can\s+spend|willing\s+to\s+(?:pay|spend))\s+(?:£|€|\$|₹|USD|GBP|EUR|INR|Rs\.?)?\s*[\d,]+(?:\.\d+)?(?:\s*k)?\b/gi,
    // "under £1000", "around £500" — currency mark required
    /\b(?:under|below|up\s+to|around|about|roughly)\s+(?:£|€|\$|₹)\s*[\d,]+(?:\.\d+)?(?:\s*k)?\b/gi,
    // "£5k", "$3.5k" — short-form money
    /(?:£|€|\$|₹)\s*\d+(?:\.\d+)?\s*k\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Responsibility patterns — who does / provides what
// ---------------------------------------------------------------------------
const responsibilityPatterns: PatternEntry = {
  category: "responsibility",
  decision_type_id: "content_owner",
  label: "Content owner",
  patterns: [
    // "I will provide the content", "we'll send the script", "client provides copy"
    /\b(?:i|we|our\s+team|client|you(?:r\s+team)?)\s*(?:will|'ll|shall|can)?\s*(?:provide|supply|send|write|prepare|handle)\s+(?:the\s+|all\s+(?:of\s+)?(?:the\s+)?)?(?:content|copy|text|images?|photos?|logos?|assets?|materials?|scripts?|footage|music|descriptions?|product\s+descriptions?|brand\s+guidelines?|api\s+docs?)\b/gi,
    // "content is ready", "images are already prepared"
    /\b(?:content|images?|photos?|copy|text|logo|scripts?|footage)\s+(?:is|are)\s+(?:already\s+)?(?:ready|available|prepared|done|finished)\b/gi,
    // "you handle content", "your team writes the copy"
    /\b(?:you|your\s+team)\s+(?:handle|write|create|provide|supply)\s+(?:the\s+)?(?:content|copy|text|images?|photos?)\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Technology constraint patterns — platforms, CMS, frameworks, design tools.
// Context verbs must be followed by a known technology name (see file header).
// ---------------------------------------------------------------------------
const TECHNOLOGY_NAMES =
  "react\\s+native|react|next\\.?js|vue(?:\\.js)?|nuxt(?:\\.js)?|angular|svelte(?:kit)?|gatsby|remix|astro|wordpress|shopify|wix|squarespace|webflow|framer|ghost|drupal|joomla|php|node(?:\\.?js)?|python|ruby|laravel|django|flutter|swift|kotlin|tailwind|figma|photoshop|illustrator|premiere|after\\s+effects";

const technologyPatterns: PatternEntry = {
  category: "technology_constraint",
  decision_type_id: "technology",
  label: "Technology",
  patterns: [
    // named technologies and tools
    new RegExp(`\\b(?:${TECHNOLOGY_NAMES})\\b`, "gi"),
    // "must use React", "built with WordPress", "developed in Python"
    new RegExp(
      `\\b(?:must\\s+use|has\\s+to\\s+be\\s+built\\s+(?:with|in)|needs?\\s+to\\s+be\\s+built\\s+(?:with|in)|built\\s+(?:with|in)|developed\\s+(?:with|in)|made\\s+in)\\s+(?:${TECHNOLOGY_NAMES})\\b`,
      "gi"
    ),
    // responsive requirements
    /\b(?:mobile[-\s]friendly|responsive|mobile\s+(?:first|optimised?|optimized?))\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Hosting patterns — where the thing will live. Separate group (not part of
// technology) so a stated host settles the "hosting" decision, not technology.
// ---------------------------------------------------------------------------
const HOST_PROVIDERS =
  "aws|amazon\\s+web\\s+services|google\\s+cloud|azure|digitalocean|heroku|vercel|netlify|github\\s+pages|godaddy|hostinger|namecheap|siteground|bluehost|cpanel|shared\\s+hosting|vps|dedicated\\s+server";
const hostingPatterns: PatternEntry = {
  category: "technology_constraint",
  decision_type_id: "hosting",
  label: "Hosting",
  patterns: [
    // "hosted on our VPS", "hosting with SiteGround" — capture up to three
    // words of the host name so the quote reads as the full stated host.
    /\bhost(?:ed|ing)?\s+(?:it\s+)?(?:on|with|at)\s+(?:our|the|your|my)\s+(?:[a-z0-9]+\s+){0,2}[a-z0-9]+/gi,
    // provider names in a hosting context: "deploy to Vercel", "hosting on Netlify"
    new RegExp(`\\b(?:deploy(?:ed|ment)?|publish(?:ed)?|hosting)\\s+(?:it\\s+)?(?:to|on)\\s+(?:${HOST_PROVIDERS})\\b`, "gi"),
    // "we already have hosting", "hosting is sorted"
    /\bwe\s+(?:already\s+)?have\s+hosting\b/gi,
    /\bhosting\s+(?:is\s+)?(?:sorted|arranged|covered|ready)\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Revision patterns — rounds or limits on changes. Covers the "revisions"
// decision so a stated revision policy does not show as Missing.
// ---------------------------------------------------------------------------
const revisionsPatterns: PatternEntry = {
  category: "feature",
  decision_type_id: "revisions",
  label: "Revisions",
  patterns: [
    // "two rounds of revisions", "3 revision rounds", "unlimited revisions"
    /\b(?:one|two|three|four|five|\d+|unlimited)\s+rounds?\s+of\s+revisions?\b/gi,
    /\b(?:one|two|three|four|five|\d+|unlimited)\s+(?:revision|change)\s+rounds?\b/gi,
    /\bunlimited\s+revisions?\b/gi,
    /\brevision\s+(?:limit|rounds?|policy)\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Definition-of-done patterns — what "finished" means. Covers the
// "definition_of_done" decision when the client states an end condition.
// ---------------------------------------------------------------------------
const definitionOfDonePatterns: PatternEntry = {
  category: "feature",
  decision_type_id: "definition_of_done",
  label: "Definition of done",
  patterns: [
    // "done when the site is live", "finished when you can take orders"
    /\b(?:when|once)\s+(?:the\s+)?(?:site|website|store|app|video|copy|design|logo|system)\s+(?:is|are|goes)\s+live\b/gi,
    /\b(?:site|website|store|app)\s+is\s+live\b/gi,
    /\bfinal\s+sign[-\s]?off\b/gi,
    /\bproject\s+is\s+(?:complete|finished|done)\s+when\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Design direction patterns — brand/style references. Covers the
// "design_direction" decision when the client names a style source.
// ---------------------------------------------------------------------------
const designDirectionPatterns: PatternEntry = {
  category: "feature",
  decision_type_id: "design_direction",
  label: "Design direction",
  patterns: [
    // "brand guidelines", "style guide"
    /\b(?:brand|style)\s+guid(?:e|elines|es)\b/gi,
    // "match our brand colours", "use our existing fonts" — one possessive
    // plus an optional "existing" before the design noun.
    /\b(?:match|follow|use)\s+(?:our|your|the|my)\s+(?:existing\s+)?(?:brand\s+|company\s+)?(?:colou?rs?|palette|fonts?|typography|identity|style)\b/gi,
    /\bbrand\s+(?:colou?rs?|palette|identity|book)\b/gi,
    // "design direction", "reference sites"
    /\b(?:design\s+direction|reference\s+(?:sites?|design|designs))\b/gi,
  ],
};

// ---------------------------------------------------------------------------
// Exclusion patterns — explicit out-of-scope statements
// ---------------------------------------------------------------------------
const exclusionPatterns: PatternEntry = {
  category: "exclusion",
  decision_type_id: "features",
  label: "Exclusion",
  patterns: [
    // "no blog", "without a login", "not an e-commerce"
    /\b(?:no|not|without|excluding?|except(?:ing)?|don'?t\s+need|not\s+(?:required|needed|included?))\s+(?:an?\s+)?(?:blog|login|e[-\s]?commerce|shop|cart|newsletter|gallery|animation|cms|database|user\s+accounts?|membership|forum|app|backend)\b/gi,
    // "just a landing page", "only one page"
    /\b(?:just|only)\s+(?:an?\s+)?(?:landing\s+page|single\s+page|home\s+page|one\s+page)\b/gi,
    // "no need for X"
    /\bno\s+need\s+(?:for|to\s+have)\s+\w+/gi,
  ],
};

// ---------------------------------------------------------------------------
// Exported array — extract.ts iterates over this
// ---------------------------------------------------------------------------

/** All pattern groups in the order extract.ts should apply them. */
export const ALL_PATTERN_ENTRIES: readonly PatternEntry[] = [
  deliverablePatterns,
  featurePatterns,
  scopeQuantityPatterns,
  datePatterns,
  budgetPatterns,
  responsibilityPatterns,
  technologyPatterns,
  hostingPatterns,
  revisionsPatterns,
  definitionOfDonePatterns,
  designDirectionPatterns,
  exclusionPatterns,
] as const;
