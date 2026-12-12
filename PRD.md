# BriefReady: Product Requirements Document

| | |
|---|---|
| **Product** | BriefReady |
| **Team** | Thehood (Suhrid Sinha, Abhay Singh, Tushar Sinha) |
| **Status** | Draft v1 for Round 2 (The Build) |
| **Date** | 10 December 2026 |
| **One line** | Paste a vague client request. Get an editable brief that separates what was confirmed from what is unclear or missing, plus the questions to send the client. |

---

## 1. Problem statement

Freelancers and small teams receive project requests as short chat messages or emails, such as "Build a modern website quickly." These leave out the number of pages, the features, who supplies content, what "quickly" means and what "done" looks like. When the builder guesses, the client and builder expect different results. The mismatch shows up late, as rework, scope disputes and unpaid revisions.

The gap is the moment between receiving the message and sending the quote. Project tools such as Trello, Asana and Notion assume a brief already exists. Blank brief templates make the user do the hard part by hand: reading an unstructured message and spotting what it does not say. General AI summarisers often make it worse, because they turn a vague message into a fluent, confident summary that quietly fills the gaps.

**Core principle: no silent assumptions.** The product may never present a guess as a fact. Anything not stated by the client becomes "To be confirmed" and a question.

---

## 2. Target users

### Personas (illustrative archetypes)

**Persona 1: Asha, solo freelance web developer (primary)**
- Takes enquiries by WhatsApp, email and Instagram DMs, usually alone.
- Pain: underquotes because she did not notice what was missing, then absorbs the cost of extra revisions.
- Needs: a fast way to see what the client actually committed to, and a ready list of questions to send back.
- Success looks like: she sends one clear clarification message instead of five scattered ones, and quotes with confidence.

**Persona 2: Rohan, owner of a 3-person design studio (secondary)**
- The person who reads the enquiry is the same person who builds, so there is no account manager.
- Pain: each teammate scopes enquiries differently, and disputes surface at delivery.
- Needs: a consistent, repeatable first-pass review that anyone on the team can run.
- Success looks like: a brief he can copy into a shared document and agree on before work begins.

**Persona 3: Meera, final-year student taking her first paid projects (secondary)**
- Does not yet know which questions to ask, so gaps go unnoticed.
- Pain: accepts vague work and learns the missing questions the hard way.
- Needs: guidance on what a complete request contains, shown on her own client's message.
- Success looks like: she learns the standard questions by seeing them applied to real requests.

**Indirect user: the client.** Non-technical, writes short requests. Benefits from receiving one clear, prioritised list of questions instead of repeated back-and-forth. The client does not use the product directly.

---

## 3. Goals and non-goals

### Goals
1. Let a user go from a pasted request to a reviewed draft brief and a question list in under a minute.
2. Make every Confirmed or Unclear point traceable to the client's exact words, and make that traceability enforced by the product rather than promised.
3. Produce a brief that contains no unstated assumption: only Confirmed details, with everything else marked "To be confirmed".
4. Give the user a short, prioritised set of client questions that can be copied and sent as-is.
5. Keep the user in control: everything is editable, and nothing is sent anywhere automatically.
6. Keep client text private: the MVP processes text in the browser and stores nothing.

### Non-goals (for the MVP and the event)
- Project management, task tracking, time tracking or invoicing.
- Price estimation, quoting or contract generation.
- Chatting with or messaging the client from inside the product.
- User accounts, saved history, teams or any server-side storage.
- Integrations with email, WhatsApp, Slack or project tools.
- A server-side AI model. (A guarded, opt-in AI layer is a later option, not an MVP dependency.)
- Understanding requests with perfect coverage. The MVP favours precision over recall: when unsure, it asks rather than assumes.

---

## 4. Features

### MVP (must-have): the smallest thing a judge or user can use end to end

| ID | Feature | Why it is in the MVP |
|---|---|---|
| M1 | **Paste input.** One text box for one request, a Review button, and an "Try an example" option. | The core input. Examples let a first-time visitor see value without writing a request. |
| M2 | **Original request view.** The pasted text stays visible beside the results, unchanged. | Required by the problem statement. Quotes only make sense next to the source. |
| M3 | **Classifier.** Extracts stated deliverables, features, scope quantities, dates, budget, responsibilities, technology constraints and explicit exclusions, and labels each point Confirmed, Unclear or Missing. | The heart of the product. |
| M4 | **Quoted evidence.** Every Confirmed and Unclear point shows the client's phrase. | Required. This is the user's proof for each claim. |
| M5 | **Evidence guard.** Any point whose quote does not match the original text exactly is dropped before display. A visible indicator shows that quotes were verified. | Turns "no silent assumptions" into an enforced rule. |
| M6 | **Vague-term and hedge flagging.** Words like "modern", "simple", "ASAP", "quickly", "maybe", "something like" are flagged Unclear, and stated details wrapped in hedges are downgraded from Confirmed. | Required. Prevents false confidence. |
| M7 | **Missing-decision detection.** Checks for decisions every project needs (deliverable, size, features, deadline, budget, content owner, design direction, technology, hosting, revisions, definition of done) and lists any not settled. | Required. Finds what the client did not say. |
| M8 | **Click-to-highlight.** Selecting a finding highlights its phrase in the original text, and selecting highlighted text selects its finding. | Makes verification a one-click action. |
| M9 | **Draft brief.** Built only from Confirmed points. Everything else reads "To be confirmed". Every field is editable. | Required. The main output. |
| M10 | **Deliverables checklist.** Derived from confirmed deliverables, scope and features, with unresolved items added as "To be confirmed". Items can be ticked, edited, added and removed. | Required. |
| M11 | **Client questions.** A short, prioritised list generated from Unclear and Missing points: ask first, ask next, can wait. | Required. One question per topic, not one per word. |
| M12 | **Edit and copy.** Edit any text, then copy the brief, the checklist, or the selected questions as plain text in one click. | Required. No integration needed. |
| M13 | **Privacy and honesty notices.** A short note that text stays in the browser, and a note that labels are suggestions for the user to check. | Responsible design, and sets correct expectations. |

### V2 (should-have)

| ID | Feature |
|---|---|
| V2-1 | **Contradiction check.** Flag conflicting statements, for example "one-page site" next to "ten sections with an online shop". |
| V2-2 | **Client-reply loop.** Paste the client's answers and watch items move from Unclear or Missing to Confirmed, with a visible change history. |
| V2-3 | **Project-type packs.** Tailored checklists and vague-term lists for websites, apps, design, copywriting and video. |
| V2-4 | **Export.** Download the brief as Markdown, PDF or Word. |
| V2-5 | **Local history.** Save past reviews on the user's own device only, with a clear delete button. |
| V2-6 | **Question ranking by impact.** Order questions by how much their answer changes price or timeline. |

### Later (nice-to-have)

| ID | Feature |
|---|---|
| L-1 | **Guarded AI assistance.** Optional, opt-in language-model extraction for unusual phrasing, still forced through the evidence guard so it can only quote the client. |
| L-2 | **Client-facing form.** Turn the question list into a short web form the client can fill in. |
| L-3 | **Capture tools.** Browser extension or email plug-in to send a message straight into BriefReady. |
| L-4 | **More languages**, including mixed-language messages common in everyday chats. |
| L-5 | **Team workspace.** Shared briefs, shared question templates and review comments. |
| L-6 | **Quote support.** Use confirmed scope to help prepare an estimate or statement of work. |

**MVP cut line.** If time runs short, drop in this order: M13 polish, example loader details, M8 reverse selection (text to finding). Never drop M3, M4, M5, M9, M11 or M12, because without them the core workflow does not exist.

---

## 5. User stories

Format: *As a [user], I want [action], so that [benefit].* Each story maps to features above.

**Input and review**
1. As a freelancer, I want to paste a client's message into one box, so that I can review it without retyping anything. *(M1)*
2. As a first-time visitor, I want to load an example request, so that I can see what the product does before using my own text. *(M1)*
3. As a freelancer, I want to see the original message beside the results, so that I can check findings against what the client really wrote. *(M2)*
4. As a freelancer, I want each point labelled Confirmed, Unclear or Missing, so that I know at a glance what I can rely on. *(M3)*
5. As a freelancer, I want the client's exact phrase shown for every Confirmed and Unclear point, so that I can trust or challenge it. *(M4)*
6. As a freelancer, I want to click a finding and see its phrase highlighted in the original text, so that I can verify it in one step. *(M8)*
7. As a freelancer, I want vague words such as "modern" or "ASAP" flagged, so that I do not mistake them for real requirements. *(M6)*
8. As a freelancer, I want decisions the client never mentioned listed, so that I notice what is missing before I quote. *(M7)*
9. As a cautious user, I want the product to drop any finding it cannot support with an exact quote, so that I am never shown something the client did not say. *(M5)*

**Output**
10. As a freelancer, I want a draft brief built only from confirmed details, so that nothing in it is a guess. *(M9)*
11. As a freelancer, I want unresolved fields to read "To be confirmed", so that gaps are visible and cannot be missed. *(M9)*
12. As a freelancer, I want a deliverables checklist, so that I can track what I have agreed to build. *(M10)*
13. As a freelancer, I want a short, prioritised list of questions for the client, so that I can clear up the most important gaps first. *(M11)*
14. As a studio owner, I want to edit the brief, checklist and questions, so that I can correct the tool and add my own context. *(M12)*
15. As a freelancer, I want to copy the result with one click, so that I can paste it into email, chat or a document. *(M12)*

**Trust and privacy**
16. As a freelancer handling confidential requests, I want to know the text stays in my browser, so that I can use it with real client messages. *(M13)*
17. As a student, I want to see which standard questions apply to a typical request, so that I learn what a complete brief needs. *(M7, M11)*

**V2 examples**
18. As a freelancer, I want conflicting statements flagged, so that I resolve contradictions before I start work. *(V2-1)*
19. As a freelancer, I want to paste the client's reply and see what is now settled, so that the brief improves with each exchange. *(V2-2)*

---

## 6. Key user flows

### Flow A: Review a request (primary)
1. The user opens BriefReady and sees one text box, a Review button and an example option.
2. The user pastes the client's message.
3. The user presses Review.
4. The product shows two panels: the original message (left) and the findings (right).
5. A summary shows the counts of Confirmed, Unclear and Missing points and a note that all quotes were verified against the text.
6. The user reads the findings grouped by label. Each Confirmed or Unclear item shows its quote.
7. The user selects a finding, and its phrase is highlighted in the original message. The user can also select a highlighted phrase to jump to its finding.
8. The user opens the Brief tab and sees a draft with confirmed details filled in and "To be confirmed" everywhere else.
9. The user opens the Questions tab and sees a prioritised list.

### Flow B: Edit and send
1. In the Brief tab, the user edits any field, for example correcting a detail or adding context.
2. In the Checklist tab, the user ticks, edits, adds or removes items.
3. In the Questions tab, the user removes questions they do not need and edits wording.
4. The user presses Copy on the Questions tab. The product confirms the copy.
5. The user pastes the message into their chat or email and sends it to the client.
6. The user returns to the Brief tab and copies it into their own document or notes.

### Flow C: First-time visitor with no request ready
1. The user opens the product and presses the example option.
2. A sample vague request fills the box.
3. The user presses Review and follows Flow A to see a full result.

### Flow D: Edge cases
- **Empty or very short input.** The product asks the user to paste a longer request and does not show an empty result.
- **Very detailed request.** Most points are Confirmed, the Missing list is short, and the product says so plainly instead of inventing gaps.
- **Request with nothing recognisable.** The product shows the Missing checklist and the standard questions, and says it found no stated details to confirm.
- **Very long input.** The product accepts it up to a stated limit and tells the user if text was cut off.
- **Re-running after edits.** If the user presses Review again with their edits unsaved, the product warns that edits to the draft will be replaced.

---

## 7. Success metrics

Targets below are goals the team sets, not results. Because the MVP stores nothing and collects no analytics, most measures come from the team's own test set and from observed test sessions.

### Quality and trust (the most important)
| Metric | Target | How measured |
|---|---|---|
| Confirmed or Unclear findings whose quote exactly matches the request | **100%** | Automated test on every sample request |
| Confirmed findings that are actually correct | **95% or higher** | Test set of 20+ varied requests with expected labels |
| Vague terms from the list that get flagged | **90% or higher** | Same test set |
| Hedged statements wrongly left as Confirmed | **Under 5%** | Same test set |

### Usability and value
| Metric | Target | How measured |
|---|---|---|
| A first-time user completes paste, review, copy without help | **At least 4 of 5 test users** | Observed sessions |
| Time from paste to full result | **Under 1 second** for a typical request | Measured in the browser |
| Time for a user to reach a copyable question list | **Under 1 minute** | Observed sessions |
| Test users who say the question list is something they would actually send | **At least 3 of 5** | Short feedback question |

### Event delivery
| Metric | Target |
|---|---|
| A judge can open the link and complete the core workflow with no walkthrough | **Yes / No** |
| Core workflow works end to end on the deployed link | **Yes / No** |
| Repository shows commits from all three members | **Yes / No** |

### After the event (if it continues)
Share of reviews that end with a copy action, share of reviews where the user edits the brief, and the share of users who return. These need privacy-respecting, opt-in counting, which is a V2 decision.

---

## 8. Risks, assumptions and open questions

### Risks
| Risk | Impact | Mitigation |
|---|---|---|
| Rule-based extraction misses unusual phrasing | Missed points | Safe failure: anything unrecognised becomes Missing and turns into a question. Grow the rule sets from the test set. |
| A wrong Confirmed label gives false confidence | The most harmful failure | Precision-first design, hedge and negation handling, evidence guard, and a visible note that the user should check labels. |
| Users trust the tool blindly | Mis-scoped projects | Show quotes for every claim, keep everything editable, and state that labels are suggestions. |
| Confidential client text is pasted in | Privacy harm if leaked | Browser-only processing, no storage, no analytics on content, and a clear notice. |
| Judges see it as "just keyword matching" | Lower originality score | Explain the evidence guard and safe-failure design, and show measured test results. |
| Time runs short before the deadline | Core workflow incomplete | Fixed cut line (section 4), and the core workflow built first. |
| Deployed link fails during judging | Core workflow not testable | Static hosting with no backend, deployed early, re-tested in a private window. |
| Messages in other languages or mixed languages | Poor results | State English-first in the MVP, and show a clear message when little is recognised. |
| Team contributions are unclear | Fairness and rule problems | Small commits by each member, and honest individual contribution statements. |

### Assumptions
- Most requests are short (a few hundred to a couple of thousand characters) and written in English.
- Users want to send questions back to the client, not only to review internally.
- One request per session is enough for the MVP.
- Users are comfortable with a browser-only tool and do not need accounts.
- Desktop is the main device, but the layout must stay usable on a phone.
- A fixed list of standard project decisions is good enough to find most gaps in the MVP.

### Open questions
1. How much does the judging panel value an AI component versus a deterministic, testable engine? (Current choice: deterministic engine, AI as a guarded later option.)
2. Should the draft brief show the client's unclear wording next to "To be confirmed" (for example, "To be confirmed; client wrote 'quickly'"), or keep the brief strictly free of it?
3. Is relative-date wording such as "by Friday" Unclear, since the reference date is unknown, or is it specific enough to Confirm?
4. Which project types matter most for the sample requests: websites only, or apps and design as well?
5. What character limit is right for the input box?
6. Which hosting platform will the team use, and who owns the deployment?
7. What accessibility target should the team commit to (for example WCAG AA for contrast and keyboard use)?
8. After the event, is the goal a real product for freelancers, a portfolio project, or both? This changes the V2 priorities.

---

## 9. Constraints that shape the MVP

- **Timeline:** Round 2 closes Sunday 13 December 2026, 10:00 AM IST.
- **Team:** three members, so scope must stay small.
- **Hosting:** a static site with no backend, so judges always get a working link.
- **Disclosure:** AI tools, templates and external services used during the build must be disclosed.
- **Judging focus:** the core workflow working end to end, reliability, progress against the plan, three named improvements for Round 3, and basic usability.
