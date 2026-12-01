# STITCH_PROMPTS.md: ClaimSmart screen design prompts

Version 1.1 · 01 Dec 2026 · Built from `docs/PRD.md` v0.3 (Sections 8 and 9). v1.1: motor policies show a separate Glass excess (P2, P5, P6)

> The PRD wins. If Stitch changes a label, an order or a message, keep the design's look but build the PRD's wording. The differences are recorded in the plan's design-corrections table (Section 7.3) at B8.

---

## 1. How to use this file

1. In Google Stitch, start **one project** called "ClaimSmart". Keep every screen in it so the style stays consistent.
2. Generate **P0 Style guide (S10)** first. Refine it until you like the colours, buttons and cards. Every other screen copies it.
3. Generate next the screen you want as the visual anchor. We suggest **S7 Claims queue** (desktop) and **S2 My policies and claims** (mobile). Refine both, then do the rest in the order below.
4. Paste **one prompt at a time**. Each prompt already contains the short design system block (Section 2), so Stitch has the rules even if it forgets earlier screens.
5. If Stitch drops a state, follow up with: *"Add the missing <state name> state as another frame next to the others, same style."*
6. **Export each screen** (code + PNG) into its own folder in `/design`, using the folder name given in each prompt, for example `/design/S7-claims-queue/`. Put `code.html` and `screen.png` inside.
7. When every folder is in `/design`, tell Claude **"Designs are ready"**.

### Order and folder names

| # | Prompt | Screen | Width | Export folder |
|-|-|-|-|-|
| 1 | P0 | S10 Style guide and components | both | `/design/S10-style-guide/` |
| 2 | P7 | S7 Claims queue | 1280 | `/design/S7-claims-queue/` |
| 3 | P2 | S2 My policies and claims | 360 | `/design/S2-my-claims/` |
| 4 | P1 | S1 Landing and sign in | 360 + 1280 | `/design/S1-landing/` |
| 5 | P3 | S3 New claim step 1 | 360 | `/design/S3-new-claim-incident/` |
| 6 | P4 | S4 Documents and AI extraction | 360 | `/design/S4-documents-extraction/` |
| 7 | P5 | S5 Review and submit | 360 | `/design/S5-review-submit/` |
| 8 | P6 | S6 Claim details and timeline | 360 | `/design/S6-claim-details/` |
| 9 | P8 | S8 Claim review | 1280 | `/design/S8-claim-review/` |
| 10 | P9 | M4 Assessor decision | 1280 | `/design/M4-decision/` |
| 11 | P10 | M1, M2, M3 pop-ups | 360 | `/design/M1-M3-popups/` |
| 12 | P11 | S11 Not found / no access | 360 + 1280 | `/design/S11-not-found/` |
| 13 | P12 | S9 Claims assistant (optional, F10) | 360 | `/design/S9-claims-assistant/` |

---

## 2. Design system (already inside every prompt; kept here for reference)

**Brand feeling:** calm, trustworthy, clear, like a modern South African bank or insurer. No playful illustrations, no stock photos of people, no gradients except a very subtle one on the landing hero.

| Token | Value | Use |
|-|-|-|
| Brand navy | `#0B2545` | Header bar, logo, headings on light backgrounds |
| Action teal | `#0F766E` (hover `#115E59`) | Primary buttons, links, active tab, focus ring |
| Background | `#F5F7FA` | Page background |
| Surface | `#FFFFFF` | Cards, tables, modals |
| Border | `#D1D5DB` | Inputs, card borders, table lines |
| Text | `#111827` | Body text |
| Muted text | `#4B5563` | Helper text, labels in tables |
| Danger | `#B91C1C` | Errors, danger buttons |
| Warning | `#92400E` on `#FEF3C7` | Notices (late notification, possible duplicate) |
| AI accent | `#7E22CE` on `#F3E8FF` | **Only** for "Suggested by AI" labels, with a small sparkle icon |
| Fictional-data banner | `#1F2937` text on `#FDE68A` | Thin banner at the very top of every screen |

**Status chips** (pill shape, icon + word, never colour alone):

| Status | Text / background | Icon |
|-|-|-|
| Draft | `#374151` / `#F3F4F6` | pencil |
| Submitted | `#1D4ED8` / `#DBEAFE` | paper plane |
| In review | `#5B21B6` / `#EDE9FE` | magnifying glass |
| More info needed | `#92400E` / `#FEF3C7` | alert circle |
| Approved | `#166534` / `#DCFCE7` | check circle |
| Rejected | `#B91C1C` / `#FEE2E2` | x circle |
| Withdrawn | `#374151` / `#F3F4F6` | arrow back |

**Flag chips** (smaller, outlined): Late notification (clock), Possible duplicate (copy), Low confidence (alert triangle), Changed by policyholder (edit). All use the warning colours.

**Typography:** Inter. Page title 24 px semibold (mobile) / 28 px (desktop); section title 18 px semibold; body 16 px; helper 14 px; never smaller than 14 px. Amounts use tabular numbers and the South African format `R 12 345,67`.

**Spacing and shape:** 4 px grid (4, 8, 12, 16, 24, 32, 48). Inputs and buttons 8 px radius, 48 px tall. Cards 12 px radius, 1 px border `#D1D5DB`, no heavy shadows. Touch targets at least 44 × 44 px.

**Icons:** simple outline icons (Lucide style), 20 to 24 px.

**Accessibility:** WCAG 2.2 AA contrast; visible 3 px teal focus outline; every input has a visible label above it and helper or error text below it; errors use a red border + icon + message.

**Layouts:** Policyholder screens are mobile-first at **360 px**, one column, with the primary button sticky at the bottom. Assessor screens are desktop at **1280 px**, with a top header bar and a wide content area.

---

## 3. Prompts

### P0: Style guide and components (S10)

```
Design a style guide and component sheet for "ClaimSmart", a web app where South African policyholders submit motor and household insurance claims and claims assessors review them. AI reads invoices and suggests details, but people confirm everything and assessors make every decision. Brand feeling: calm, trustworthy, clear, like a modern South African bank. No stock photos, no illustrations of people.

Show on one canvas, in labelled sections:
1. Logo: the word "ClaimSmart" in navy #0B2545 with a simple shield-and-tick icon. Show it on white and on navy.
2. Colours as swatches with hex codes: navy #0B2545, action teal #0F766E (hover #115E59), background #F5F7FA, surface #FFFFFF, border #D1D5DB, text #111827, muted #4B5563, danger #B91C1C, warning #92400E on #FEF3C7, AI accent #7E22CE on #F3E8FF, banner #1F2937 on #FDE68A.
3. Typography with Inter: page title 28/24 px semibold, section title 18 px semibold, body 16 px, helper 14 px, an amount "R 12 345,67" with tabular numbers.
4. Buttons, 48 px tall, 8 px radius: primary (teal, white text), secondary (white, teal border and text), danger (red), text link; each in default, hover, focus (3 px teal outline), disabled (grey #D1D5DB) and loading ("Saving…" with spinner).
5. Form fields with the label above and helper text below: text input, textarea with character counter "0 / 2 000", select, date picker, radio cards, checkbox, file upload drop zone with "Add document". Show default, focus, filled, error (red border, icon, message "This field is required.") and disabled.
6. Status chips (pill, icon + word): Draft (grey, pencil), Submitted (blue #1D4ED8 on #DBEAFE, paper plane), In review (purple #5B21B6 on #EDE9FE, magnifier), More info needed (amber #92400E on #FEF3C7, alert circle), Approved (green #166534 on #DCFCE7, check), Rejected (red #B91C1C on #FEE2E2, x), Withdrawn (grey, arrow back).
7. Flag chips, small and outlined in amber: "Late notification", "Possible duplicate", "Low confidence", "Changed by policyholder".
8. AI extraction field component: label "Supplier", value "Demo Glass Fitment (Pty) Ltd", a small purple sparkle icon with the tag "Suggested by AI. Please check", confidence text "High", a "Confirm" button and an "Edit" link. Also show the low-confidence version with the amber note "Low confidence. Please check carefully" and the confirmed version with a green tick "Confirmed".
9. Cards (white, 12 px radius, 1 px border), a step indicator "Step 1 of 3", a timeline item, a table row, a toast "Your claim has been submitted.", a modal frame, a skeleton loading block, an empty state, an error state "Something went wrong on our side. Please try again." with "Try again", an offline banner "You're offline. Changes will be saved when you reconnect."
10. The fictional-data banner, full width, thin: "Demo app: all people, policies and claims are fictional."
11. Headers: mobile policyholder header (logo, menu) and desktop assessor header (logo, "Claims queue", assessor name "Johan van Wyk", "Sign out").

Spacing on a 4 px grid. Touch targets at least 44 px. WCAG AA contrast. Outline icons in Lucide style.
```

---

### P1: Landing and sign in (S1)

```
Design screen S1 "Landing and sign in" for ClaimSmart, in two sizes side by side: mobile 360 px and desktop 1280 px. Use the ClaimSmart style guide: navy #0B2545, action teal #0F766E, background #F5F7FA, Inter font, 8 px radius buttons 48 px tall, 12 px radius cards, outline icons, WCAG AA.

Content, top to bottom:
- Thin fictional-data banner (#1F2937 on #FDE68A): "Demo app: all people, policies and claims are fictional."
- Header: ClaimSmart logo (shield-and-tick icon + wordmark) on white.
- Hero on a very subtle navy-to-white background: heading "Claims made simple. Decisions made by people." and a short line "Submit motor and household claims from your phone. A real assessor reviews every claim."
- Three points, each with an outline icon: "Submit a claim from your phone in minutes" (phone), "AI reads your invoice so you don't retype it" (sparkle, in the purple AI accent #7E22CE), "A real assessor reviews every claim" (user-check).
- Primary button "Sign in" (full width on mobile).
- Card "Try the demo" listing demo accounts by role, email only: Policyholder: lerato.demo@example.com, sipho.demo@example.com. Assessor: johan.assessor@example.com. A small note: "Passwords are shared privately with reviewers."
- Footer links: "How we use AI", "Privacy".

On desktop, put the hero text on the left and a simple, abstract card mock-up of a claim with a status chip "In review" on the right.

Also show these states as extra frames (mobile size is enough):
1. Signing in: the "Sign in" button shows a spinner and "Signing in…" and is disabled.
2. Sign-in error: a red error message above the button: "We couldn't sign you in. Please try again."
```

---

### P2: My policies and claims (S2, policyholder home)

```
Design screen S2 "My policies and claims" for ClaimSmart, mobile 360 px, the home screen for a signed-in policyholder. Use the ClaimSmart style guide: navy #0B2545, teal #0F766E, background #F5F7FA, white cards with 12 px radius and 1 px #D1D5DB border, Inter, status chips with icon + word, WCAG AA, 44 px touch targets.

Content, top to bottom:
- Fictional-data banner: "Demo app: all people, policies and claims are fictional."
- Header: ClaimSmart logo, user name "Lerato Mokoena", "Sign out".
- Greeting: "Hello, Lerato".
- Section "My policies": two compact cards.
  Card 1: car icon, "Motor · MOT-100234", "2019 VW Polo · CA 123-456", "Cover: 01 Mar 2026 – 28 Feb 2027", "Excess: R 5 000 · Glass excess: R 1 000".
  Card 2: house icon, "Household contents · HHC-200871", "12 Vilakazi Street, Soweto", "Cover: 01 Jun 2026 – 31 May 2027", "Excess: R 2 500".
- Section "My claims", newest first. Each claim is a tappable card: claim number (or "Draft"), claim type, incident date, claimed amount, status chip. Example rows:
  1. "CS-2026-000123 · Windscreen · 18 Nov 2026 · R 4 850,00" with a "More info needed" chip and a red badge "Action needed".
  2. "CS-2026-000117 · Contents loss or damage · 02 Nov 2026 · R 12 999,00" with an "In review" chip.
  3. "Draft · Accident · 25 Nov 2026 · R 0,00" with a "Draft" chip and the link "Continue".
  4. "CS-2026-000098 · Windscreen · 10 Sep 2026 · R 3 200,00" with an "Approved" chip.
- Sticky primary button at the bottom: "Start a claim".
- Small text link above it: "Ask the claims assistant".

Also show these states as extra frames:
1. Loading: grey skeleton blocks for the policy cards and three claim cards.
2. No claims yet: an empty state with the text "You haven't made any claims yet." and the button "Start a claim".
3. No policies: a notice "You don't have any active policies. Please contact your insurer." and no "Start a claim" button.
4. Error: "Something went wrong on our side. Please try again." with a "Try again" button.
5. Offline: the normal screen with an offline banner under the header: "You're offline. Changes will be saved when you reconnect."
```

---

### P3: New claim, step 1: policy and incident (S3)

```
Design screen S3 "New claim: what happened" for ClaimSmart, mobile 360 px. It is step 1 of a 3-step claim form. Use the ClaimSmart style guide: navy #0B2545, teal #0F766E, background #F5F7FA, Inter, labels above inputs, helper text below, 48 px inputs with 8 px radius, radio cards, red error style (border + icon + message), amber notices (#92400E on #FEF3C7), WCAG AA.

Content, top to bottom:
- Fictional-data banner.
- Header with a back arrow and "New claim".
- Step indicator: "Step 1 of 3: What happened" (steps: What happened, Documents, Review).
- "Which policy is this claim for?" as radio cards: "Motor · MOT-100234 · 2019 VW Polo" (selected) and "Household contents · HHC-200871 · Soweto". A third card is greyed out and not selectable: "Motor · MOT-100990 · 2021 Toyota Corolla Cross" with the note "This policy is not active".
- "What type of claim is it?" as radio cards for the motor policy: "Accident", "Theft or hijacking", "Windscreen" (selected).
- "When did it happen?" date picker, value "18 Nov 2026"; "Time (optional)".
- "Where did it happen?" text input, helper "Suburb or town", value "Randburg".
- "What happened?" textarea with counter "142 / 2 000", value "A stone hit my windscreen on the N1 and caused a long crack on the driver's side."
- Buttons: primary "Save and continue", secondary text button "Save draft and exit".

Also show these states as extra frames:
1. Validation errors: an error summary box at the top "Please fix 2 things before you continue", the date field with the error "The incident date can't be in the future." and the description field with "This field is required."
2. Outside cover: the date field with the error "This date is outside your policy's cover period (01 Mar 2026 to 28 Feb 2027)."
3. Late notification notice (amber, with clock icon): "You are reporting this more than 30 days after it happened. Your claim can still be submitted, but the assessor may ask why it was reported late."
4. Possible duplicate warning (amber, with copy icon): "You already have a claim for this policy on this date (CS-2026-000123). Are you sure this is a different incident?"
5. Theft or hijacking selected: an extra required field "SAPS case number" with helper "The reference the police gave you".
6. Saving: the primary button shows a spinner and "Saving…".
```

---

### P4: Documents and AI extraction (S4)

```
Design screen S4 "Documents" for ClaimSmart, mobile 360 px, step 2 of a 3-step claim form. This is the most important screen: AI reads an uploaded quote and SUGGESTS details, and the policyholder must confirm or correct every field. Use the ClaimSmart style guide: navy #0B2545, teal #0F766E, background #F5F7FA, Inter, white cards, AI accent purple #7E22CE on #F3E8FF used ONLY for "Suggested by AI" tags with a small sparkle icon, amber #92400E on #FEF3C7 for low confidence, WCAG AA.

Content, top to bottom:
- Fictional-data banner; header with back arrow "New claim"; step indicator "Step 2 of 3: Documents".
- Card "Documents needed for this claim" with a checklist: "Quote or invoice" (ticked green), "Photo of damage (suggested)" (not ticked).
- Upload area: dashed border box "Add document", helper "PDF, JPG or PNG, up to 10 MB. You can add up to 10 documents." and a select "Document type" (Invoice, Quote, Photo of damage, Police report, Other). On a phone, a camera icon shows that taking a photo works too.
- One uploaded file card: PDF icon, "glass-quote.pdf · 220 KB · Quote", a "Preview" link, and below it an extraction card titled "Details from your quote" with the purple tag "Suggested by AI. Please check". Four fields, each with label, value, confidence word, "Confirm" button and "Edit" link:
  1. Supplier: "Demo Glass Fitment (Pty) Ltd", High, shown as Confirmed with a green tick.
  2. Document date: "19 Nov 2026", High, shown as Confirmed.
  3. Total amount (R): "R 4 850,00", Medium, still waiting with a "Confirm" button.
  4. Description: "Replace windscreen, VW Polo 2019, incl. fitment", Low, in the low-confidence style with "Low confidence. Please check carefully" and an open edit box.
- Bottom: primary button "Continue to review" (disabled), with the helper text "Please confirm or correct every suggested detail before you continue." and a secondary "Back".

Also show these states as extra frames:
1. No documents yet: the checklist unticked and the empty upload box "Add your first document".
2. Uploading: a file card with a progress bar "Uploading… 60%".
3. Reading your document: the extraction card shows a spinner and "Reading your document…" with grey skeleton lines for the four fields.
4. All confirmed: every field has a green tick and "Continue to review" is enabled.
5. Extraction failed: the extraction card says "We couldn't read this document automatically. Please type the details yourself." with four empty labelled inputs and a "Try again" link.
6. File refused: a red error under the upload box: "This file type isn't allowed. Please upload a PDF, JPG or PNG." (and a second variant "This file is bigger than 10 MB. Please upload a smaller file.")
7. Maximum files: "Add document" is disabled with "You can add up to 10 documents."
8. Upload failed: a file card with "Upload failed. Try again." and a retry button.
```

---

### P5: Review and submit (S5)

```
Design screen S5 "Review your claim" for ClaimSmart, mobile 360 px, step 3 of 3. Use the ClaimSmart style guide: navy #0B2545, teal #0F766E, background #F5F7FA, Inter, white summary cards with an "Edit" link in each, amounts with tabular numbers in the format "R 4 850,00", WCAG AA.

Content, top to bottom:
- Fictional-data banner; header with back arrow "New claim"; step indicator "Step 3 of 3: Review".
- Summary card "Policy": "Motor · MOT-100234 · 2019 VW Polo · CA 123-456". Edit link.
- Summary card "What happened": "Windscreen · 18 Nov 2026 · Randburg" and the description. Edit link.
- Summary card "Documents": "glass-quote.pdf (Quote)", "crack-photo.jpg (Photo of damage)". Edit link.
- Summary card "Amounts": "Supplier: Demo Glass Fitment (Pty) Ltd", "Quote total: R 4 850,00", a bold line "Claimed amount: R 4 850,00", and a muted note "Your glass excess: R 1 000,00. This is the amount you pay yourself for windscreen claims."
- Checkbox: "I confirm the information I've given is true and complete."
- Sticky primary button "Submit claim".

Also show these states as extra frames:
1. Missing documents: "Submit claim" disabled, and a red box "Before you can submit, please add: a quote or invoice."
2. Flags notice: an amber notice listing "Late notification" and "Possible duplicate" so the policyholder knows the assessor will see them.
3. Submitting: button with spinner "Submitting…".
4. Submitted (success): a full-screen confirmation with a large green check, "Your claim has been submitted.", the claim number in large type "CS-2026-000124", the line "We'll show updates here.", a status chip "Submitted", and the button "Back to my claims".
5. Offline: the offline banner and "Submit claim" disabled with "You're offline. Changes will be saved when you reconnect."
```

---

### P6: Claim details and timeline (S6)

```
Design screen S6 "Claim details" for ClaimSmart, mobile 360 px, where a policyholder tracks one claim. Use the ClaimSmart style guide: navy #0B2545, teal #0F766E, background #F5F7FA, Inter, status chips with icon + word, white cards, a vertical timeline, WCAG AA.

Content, top to bottom (main frame shows status "More info needed"):
- Fictional-data banner; header with back arrow "My claims".
- Title "CS-2026-000123" with the status chip "More info needed".
- Amber "Action needed" panel: "Your assessor asked for more information:" followed by the comment in quotes "Please upload a clear photo of the whole windscreen showing the crack." and a primary button "Reply".
- Summary card: "Motor · MOT-100234 · Windscreen", "Incident: 18 Nov 2026, Randburg", "Claimed amount: R 4 850,00".
- Documents list with "Preview" links: "glass-quote.pdf · Quote", "crack-photo.jpg · Photo of damage".
- Timeline (newest first): "More information requested · Johan van Wyk (Assessor) · 22 Nov 2026, 10:14", "In review · 21 Nov 2026, 08:30", "Submitted · 19 Nov 2026, 17:02", "Draft created · 19 Nov 2026, 16:48".
- Secondary danger text button at the bottom: "Withdraw claim".

Also show these states as extra frames, each with the right status chip:
1. Submitted: chip "Submitted", text "Submitted: waiting for an assessor", "Withdraw claim" visible.
2. In review: chip "In review", no "Withdraw claim" button.
3. Approved (windscreen): chip "Approved" and an outcome card "Approved amount: R 4 850,00", "Your glass excess: R 1 000,00", bold "Amount payable: R 3 850,00", and the assessor's comment.
4. Approved with a payout: "Approved amount: R 12 999,00", "Excess: R 2 500,00", "Amount payable: R 10 499,00".
5. Rejected: chip "Rejected" and an outcome card "Reason: Incident outside cover period" with the assessor's comment.
6. Withdrawn: chip "Withdrawn by you", read-only.
7. Loading skeleton.
```

---

### P7: Claims queue (S7, assessor home)

```
Design screen S7 "Claims queue" for ClaimSmart, desktop 1280 px, the home screen of a claims assessor. Use the ClaimSmart style guide: navy #0B2545 header bar, teal #0F766E actions, background #F5F7FA, white table card with 12 px radius, Inter with tabular numbers for amounts, status chips with icon + word, small amber outlined flag chips, WCAG AA. Professional, dense but calm, like a modern banking back-office tool.

Content:
- Fictional-data banner across the top.
- Navy header bar: ClaimSmart logo (white), nav item "Claims queue" (active), right side "Johan van Wyk · Assessor" and "Sign out".
- Page title "Claims queue" with a count badge "8 new".
- Four summary tiles in a row: "Submitted 8", "In review 5", "More info needed 3", "Decided this week 21".
- Filter bar: multi-select "Status", select "Claim type", toggle "Assigned to me", search box "Search claim number", and a "Clear filters" link.
- Table with columns: Claim number, Policyholder, Claim type, Incident date, Claimed amount (right-aligned), Flags, Status, Assigned to, Days since submitted (sortable, sort arrow shown). 8 example rows with fictional South African names, for example:
  "CS-2026-000124 · Lerato Mokoena · Windscreen · 18 Nov 2026 · R 4 850,00 · (no flags) · Submitted · Unassigned · 1"
  "CS-2026-000119 · Sipho Ndlovu · Building damage · 15 Oct 2026 · R 86 400,00 · Late notification · Submitted · Unassigned · 3"
  "CS-2026-000117 · Lerato Mokoena · Contents loss or damage · 02 Nov 2026 · R 12 999,00 · Low confidence, Changed by policyholder · In review · Johan van Wyk · 6"
  "CS-2026-000121 · Anika Pretorius · Accident · 20 Nov 2026 · R 31 750,00 · Possible duplicate · Submitted · Unassigned · 2"
  Also include rows in More info needed, Approved and Rejected.
- Pagination: "Showing 1–20 of 37" with previous/next buttons.

Also show these states as extra frames:
1. Loading: skeleton rows in the table and grey tiles.
2. No results: an empty state in the table area "No claims match these filters." with a "Clear filters" button.
3. Error: "Something went wrong on our side. Please try again." with "Try again".
4. Filtered: Status filter "Submitted" applied and shown as a removable chip above the table.
```

---

### P8: Claim review, side by side (S8)

```
Design screen S8 "Claim review" for ClaimSmart, desktop 1280 px, where an assessor compares the original document with the AI-extracted and policyholder-confirmed data. Use the ClaimSmart style guide: navy #0B2545 header, teal #0F766E actions, background #F5F7FA, white panels with 12 px radius, Inter with tabular numbers, status chips with icon + word, amber flag chips, AI accent purple #7E22CE on #F3E8FF ONLY for AI-suggested values, WCAG AA.

Layout:
- Fictional-data banner; navy header bar as on the claims queue with "← Back to queue".
- Top bar card: "CS-2026-000117" with the status chip "In review", "Policyholder: Lerato Mokoena", "Policy: HHC-200871 (Household contents)", "Assigned to: Johan van Wyk", flag chips "Low confidence" and "Changed by policyholder", and on the right a primary button "Make a decision".
- Two panels below, about 55/45:
  LEFT panel "Documents": tabs "tv-invoice.pdf (Invoice)" (active) and "tv-damage.jpg (Photo)", a document viewer showing an invoice page from "Demo Electronics Rosebank" with zoom in/out and page "1 of 1" controls.
  RIGHT panel, stacked cards:
  1. "Policy": "Cover: 01 Jun 2026 – 31 May 2027", "Sum insured: R 150 000,00", "Excess: R 2 500,00".
  2. "Incident": "Contents loss or damage · 02 Nov 2026 · Soweto", description "Power surge during load-shedding damaged the TV."
  3. "Extracted data" comparison table with columns: Field | Suggested by AI (with sparkle icon, purple) | Confirmed by policyholder | Confidence. Rows: Supplier | Demo Electronics Rosebank | Demo Electronics Rosebank | High. Document date | 03 Nov 2026 | 03 Nov 2026 | High. Total amount | R 12 099,00 | R 12 999,00 with an amber "Changed by policyholder" marker | Low. Description | 55" LED TV | 55" LED TV, Samsung | Medium.
  4. "Claimed amount: R 12 999,00".
- Bottom full-width card "Audit trail": a timeline with every event, actor, role and time, e.g. "Review started · Johan van Wyk (Assessor) · 21 Nov 2026, 08:30".

Also show these states as extra frames:
1. Submitted (not started): the primary button reads "Start review" instead of "Make a decision".
2. Taken by another assessor: an amber notice "Another assessor has just started this review." and "Assigned to: Naledi Khumalo" with a secondary button "Take over review".
3. Decided (read-only): chip "Approved", the outcome card "Approved amount R 12 999,00 · Excess R 2 500,00 · Amount payable R 10 499,00", the comment, and no action buttons.
4. Narrow 1024 px: the two panels stacked (document on top).
5. Loading skeleton.
```

---

### P9: Assessor decision (M4)

```
Design pop-up M4 "Make a decision" for ClaimSmart, a modal on top of the dimmed claim review screen, desktop 1280 px, modal width about 560 px. Use the ClaimSmart style guide: navy #0B2545, teal #0F766E, white modal with 12 px radius, Inter, tabular numbers, labels above inputs, red error style, WCAG AA.

Content:
- Title "Make a decision · CS-2026-000117", close (x) button.
- Three radio cards in a row: "Approve" (check icon), "Reject" (x icon), "Request more info" (help icon). Main frame: Approve selected.
- Approve fields: "Approved amount (R)" input "12 999,00"; a live calculation box: "Excess: R 2 500,00" and bold "Amount payable: R 10 499,00"; "Comment for the policyholder" textarea, helper "At least 10 characters".
- Footer note in muted text: "Decisions can't be changed after you confirm."
- Buttons: primary "Confirm decision", secondary "Cancel".

Also show these states as extra frames:
1. Reject selected: a select "Reason" with options Not covered by policy, Incident outside cover period, Excess higher than loss, Insufficient documents, Suspected misrepresentation, Other; and the comment textarea; primary button in danger red "Confirm decision".
2. Request more info selected: only a textarea "What do you need from the policyholder?" with example text "Please upload a clear photo of the whole windscreen showing the crack."
3. Approved amount not above the excess: amber warning "The approved amount is not more than the excess. Nothing will be payable." and "Amount payable: R 0,00".
4. Validation errors: comment field error "Please write at least 10 characters." and reason field error "Please choose a reason."
5. Saving: "Confirm decision" with spinner "Saving…".
```

---

### P10: Pop-ups M1, M2 and M3 (policyholder)

```
Design three pop-ups for ClaimSmart on mobile 360 px, each as a bottom sheet over the dimmed claim details screen. Use the ClaimSmart style guide: navy #0B2545, teal #0F766E, white sheet with 16 px top radius, Inter, 48 px buttons, labels above inputs, WCAG AA.

M1 "Document preview": full-height sheet with the file name "glass-quote.pdf", type "Quote", "Uploaded 19 Nov 2026", a large preview of a PDF page from "Demo Glass Fitment (Pty) Ltd", and a "Close" button. Extra frames: loading (spinner), and expired link: "This link has expired. Please close and open the document again."

M2 "Withdraw claim": title "Withdraw claim CS-2026-000123?", text "You won't be able to undo this. If you need to claim again, you'll have to start a new claim.", buttons: danger "Withdraw claim" and secondary "Keep my claim".

M3 "Reply to your assessor": shows the assessor's request in a grey quote box "Please upload a clear photo of the whole windscreen showing the crack." Then a textarea "Your reply" with counter "0 / 2 000", an "Add document" button with one attached file "windscreen-full.jpg · Photo of damage", and a primary button "Send reply". Extra frames: empty reply error "Add a comment or a document before sending.", and sending (spinner "Sending…").
```

---

### P11: Not found / no access (S11)

```
Design screen S11 for ClaimSmart in mobile 360 px and desktop 1280 px, using the ClaimSmart style guide (navy #0B2545, teal #0F766E, background #F5F7FA, Inter, WCAG AA). Fictional-data banner and the normal header at the top. Centred card with a simple outline icon and two variants:
1. "We couldn't find that page." (or "We couldn't find that claim.") with a primary button "Go to my home page".
2. "You don't have access to this page." with a lock icon and the same button.
Calm and helpful, no humour, no illustrations of people.
```

---

### P12: Claims assistant (S9, optional F10)

```
Design screen S9 "Claims assistant" for ClaimSmart, mobile 360 px, a chat where a policyholder asks questions about their own claims. Use the ClaimSmart style guide: navy #0B2545, teal #0F766E, background #F5F7FA, Inter, AI accent purple #7E22CE on #F3E8FF for the assistant's avatar and label, WCAG AA.

Content:
- Fictional-data banner; header with back arrow "Claims assistant".
- A pinned notice at the top: "I'm an AI assistant. I can make mistakes. For decisions about your claim, your assessor's comments are what count."
- Suggested question chips: "What's the status of my claim?", "What is an excess?", "Why was more information requested?"
- Conversation: user bubble (teal, right) "What's the status of my claim?"; assistant bubble (white with purple sparkle avatar, left) "Your windscreen claim CS-2026-000123 needs more information. Your assessor asked for a clear photo of the whole windscreen. You can reply from the claim's page." with a link button "Open claim".
- Text input "Ask a question" and a "Send" button at the bottom.

Also show these states as extra frames:
1. Thinking: assistant bubble with three dots "Thinking…".
2. Error: "The assistant isn't available right now. Your claim details are on 'My claims'."
3. Refusal: user asks about claim "CS-2026-000119" (not theirs); assistant answers "I can only discuss your own claims."
```

---

## 4. Checklist before saying "Designs are ready"

- [ ] All 13 folders exist in `/design`, each with `code.html` and `screen.png`.
- [ ] Every state listed in each prompt is in its export (check the frames).
- [ ] Status chips look the same on S2, S6, S7 and S8.
- [ ] "Suggested by AI" purple is used only for AI values.
- [ ] No real names, logos, number plates or companies slipped in (Stitch sometimes adds them; if so, regenerate or note it).
- [ ] Text on teal and navy is readable (Stitch can lighten colours; note any change).
