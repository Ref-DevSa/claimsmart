# ClaimSmart: Product Requirements Document

Refilwe Segoe · Draft v0.3 · 01 Dec 2026

> **Fictional data only.** Every person, policy, vehicle, address, invoice and claim in this document and in the app is made up. No real personal data is used anywhere.

## Document details

| Field | Value |
|-|-|
| Product name | ClaimSmart |
| Author | Refilwe Segoe |
| Type of project | Personal portfolio project (for job applications at banks, insurers and fintechs) |
| Repository | GitHub: name to be added (Q6, Section 15.3). This file is `docs/PRD.md` |
| Version | v0.3 |
| Status | Draft: waiting for the owner's review |
| Related documents | `docs/BUSINESS.md` (users, impact and business model); `docs/IMPLEMENTATION_PLAN.md` (how it is built) |

## Change log

| Version | Date | Section(s) changed | What changed |
|-|-|-|-|
| v0.3 | 01 Dec 2026 | 1.7, 4.4 (BR7), 8.2 (S2, S5, S6, M4), 8.4, 10.1, 14.3 | Owner confirmed Q1 (claim types, required documents, 30-day late notification, reject reasons, terminology). Motor policies now have a separate, lower **Glass excess** for Windscreen claims |
| v0.2 | 01 Dec 2026 | 10, 11.1, 11.3, 12.5, 14.3 | Azure facts checked against Microsoft docs: database is Cosmos DB for MongoDB **(RU)** lifetime free tier in South Africa North; Content Understanding is not offered in South Africa North, so it runs in Sweden Central for reading documents only; Q3 and Q4 answered |
| v0.1 | 01 Dec 2026 | All | First draft. Decisions from 01 Dec 2026: Microsoft Entra External ID for sign-in, Azure Cosmos DB for MongoDB, TypeScript, realistic South African short-term insurance rules, portfolio project with no deadline |

---

## 1. Product overview

**1.1 Product name:** ClaimSmart

**1.2 One-line pitch:** ClaimSmart helps South African policyholders submit motor and household insurance claims in minutes, and helps assessors review them faster. AI reads the invoices and quotes, and a person always makes the decision.

**1.3 Problem statement:** Lodging a short-term insurance claim in South Africa still often means phoning a call centre, emailing photos and PDFs, and retyping the same supplier, date and amount details that are already on the invoice. Claims staff then retype that data again from attachments into the claims system. This causes:

- slow first contact and long settlement times, which are a leading reason for complaints to the insurance Ombud;
- typing mistakes in amounts and dates, which lead to rework and disputes;
- policyholders not knowing where their claim is, so they phone in for updates, which costs the insurer call-centre time;
- assessors losing time on admin instead of judging the claim.

**1.4 Solution:** A web app with two sides:

- **Policyholders** sign in, choose their policy, describe what happened, and upload an invoice, quote or photos. ClaimSmart reads the invoice or quote with Azure Content Understanding and **suggests** the supplier, date, amount and description. The policyholder confirms or corrects every suggestion before submitting. They can then track the claim's status and reply when the assessor needs more information.
- **Assessors** see a queue of claims, filter it by status and type, open a claim, and see the AI-extracted data next to the original document. They then approve, reject or ask for more information, always with a comment.

**1.5 Platform:** A responsive web app that runs in the browser. Policyholder screens are designed mobile-first (360 px wide), because most people take photos of damage on their phones. Assessor screens are designed desktop-first (1280 px wide), because assessors work at a desk with two documents side by side. All screens work at both sizes.

**1.6 Vision:** In two years, ClaimSmart could be a white-label claims front door that a South African insurer, broker or bancassurer puts in its own app, cutting first-notice-of-loss time from days to minutes.

**1.7 Key terms** (these names are used in the code)

| Term | Exact meaning in this app |
|-|-|
| Policyholder | A signed-in customer who owns one or more Policies |
| Assessor | A signed-in claims staff member who reviews Claims and makes Decisions |
| Policy | A fictional short-term insurance policy: type (Motor or Household), policy number, cover period, sum insured, Excess and insured item(s) |
| Insured item | What the Policy covers: a vehicle (Motor) or a building and/or contents at an address (Household) |
| Excess | The first amount of each Claim that the Policyholder pays themselves, in rand (for example R5 000) |
| Glass excess | A separate, lower Excess on a Motor Policy that applies to Windscreen claims instead of the main Excess (for example R1 000) |
| Applicable excess | The Excess used for a Claim: the Glass excess for Windscreen claims, otherwise the Policy's Excess |
| Sum insured | The most the Policy pays for an Insured item |
| Claim | A request by a Policyholder for payment under one Policy for one Incident |
| Claim number | The unique reference given when a Claim is submitted, for example `CS-2026-000123` |
| Incident | The event that caused the loss: date, place, type and description |
| Claim type | Motor: Accident, Theft or hijacking, Windscreen. Household: Building damage, Contents loss or damage |
| Supporting document | A file attached to a Claim: Invoice, Quote, Photo of damage, Police report (case number document) or Other |
| Extraction | The AI step that reads an Invoice or Quote and returns Suggested fields |
| Suggested field | A value that the AI read from a document (supplier, document date, amount, description), with a confidence score. It is only a suggestion |
| Confirmed field | The value the Policyholder accepted or typed after seeing the suggestion. Only Confirmed fields are used in the Claim |
| Claimed amount | The total rand amount the Policyholder asks for, taken from the Confirmed amount fields |
| Decision | The Assessor's outcome: Approve, Reject or Request more info, always with a comment |
| Approved amount | The amount the Assessor approves before the Excess is taken off |
| Amount payable | Approved amount minus Excess, never less than R0 |
| Status | Where the Claim is in its life cycle (Section 4.3) |
| Claim event | One line in a Claim's audit trail: who did what, when, from which Status to which Status, and the comment |
| Claims assistant | The optional chat helper (F10) that answers questions in plain English. It cannot change anything |

---

## 2. Users, personas and roles

### 2.1 Personas (fictional)

**Persona 1: Policyholder, "Lerato Mokoena", 34, Soweto**

- Works as an office administrator. She has a Motor policy on her 2019 VW Polo and a Household contents policy.
- Uses an Android phone for almost everything and has limited data, so pages must load fast and use little data.
- Goal: report the windscreen crack from yesterday without phoning a call centre and waiting on hold.
- Frustrations: retyping details already on the glass company's quote, and not knowing whether anyone has looked at her claim.
- What success looks like: the claim is submitted in under 5 minutes, and she can see "In review" the next day.

**Persona 2: Assessor, "Johan van Wyk", 46, Centurion**

- Claims assessor with 15 years' experience. Handles 30 to 50 claims a day.
- Works on a laptop with a second screen.
- Goal: get through the queue, spend his time on judgement, and leave a clear audit trail.
- Frustrations: retyping amounts from PDFs, opening five email attachments to find one invoice, and incomplete claims that need a phone call.
- What success looks like: he opens a claim and sees the document and the extracted figures side by side, with differences highlighted, and decides in a few minutes.

### 2.2 Roles and what each can do

| Action | Visitor (not signed in) | Policyholder | Assessor |
|-|-|-|-|
| See the landing page | Yes | Yes | Yes |
| See own Policies | No | Yes (own only) | No |
| Create, edit and delete a Draft Claim | No | Own only | No |
| Upload Supporting documents and confirm Suggested fields | No | Own Draft or More info needed Claims only | No |
| Submit or withdraw a Claim | No | Own only (Section 4.3) | No |
| See a Claim | No | Own only | All Claims |
| See the claims queue | No | No | Yes |
| Start a review, make a Decision | No | No | Yes |
| See the audit trail | No | Own Claims (status changes and assessor comments only) | Full trail |
| Use the Claims assistant (F10) | No | Own Claims only | No (out of scope for v1) |

**Every rule in this table is enforced by the API**, not only hidden in the screens (BR13).

### 2.3 One account, one role

An account is either a Policyholder or an Assessor, never both (BR14). This avoids a conflict of interest, where staff could approve their own claim.

---

## 3. Goals, success metrics and non-goals

### 3.1 Goals

1. A Policyholder can submit a complete motor or household claim with documents on a phone in under 5 minutes.
2. AI pre-fills invoice and quote details, but no data reaches an Assessor without a person confirming it.
3. An Assessor can review a claim with the document and the extracted data side by side, and record a Decision with a full audit trail.
4. The app shows real Azure skills (hosting, identity, storage, database, AI, monitoring, cost control) for AZ-900 and AI-901.

### 3.2 Success metrics (measured in demo and tests)

| Metric | Target |
|-|-|
| Time to submit a windscreen claim with one quote (demo run, phone) | Under 5 minutes |
| Invoice/quote fields pre-filled correctly on the 6 sample documents | At least 3 of 4 fields on each |
| Claims decided without an assessor comment | 0 (enforced, BR6) |
| Claims that change Status without a person's action | 0 (enforced, BR11) |
| Permission tests (Policyholder A cannot see Policyholder B's data) | 100% pass |
| Accessibility | No serious or critical axe violations on any screen; WCAG 2.2 AA |
| Monthly Azure cost while idle | Under R100 (target R0 on free tiers), with a budget alert |

### 3.3 Non-goals (v1)

1. No real insurer, real policies or real personal data.
2. No payments or bank details. "Amount payable" is shown, but nothing is paid.
3. No automatic decisions or fraud scoring by AI.
4. No policy sales, quotes for new cover, or policy changes.
5. No life, health, funeral or commercial insurance. Motor and household only.
6. No native mobile app. The web app is responsive.
7. No email, SMS or WhatsApp notifications in v1. Status is shown in the app.

---

## 4. Features, business rules and notifications

### 4.1 Features

| ID | Feature | Priority | Stories | Screens |
|-|-|-|-|-|
| F1 | Sign-in and roles (Entra External ID) | Must | US1, US2 | S1, S11 |
| F2 | My policies and my claims | Must | US3 | S2 |
| F3 | New claim (Draft, Policy, Incident) | Must | US4, US5 | S3 |
| F4 | Supporting documents upload | Must | US6 | S4 |
| F5 | AI extraction with human confirmation | Must | US7, US8 | S4, M1 |
| F6 | Review and submit | Must | US9 | S5 |
| F7 | Track a claim and reply to "More info needed" | Must | US10, US11, US12 | S6, M2, M3 |
| F8 | Assessor claims queue with filters | Must | US13 | S7 |
| F9 | Assessor review and Decision | Must | US14, US15, US16 | S8, M4 |
| F10 | Claims assistant chat (build Phase 2, optional) | Could | US17 | S9 |
| F11 | Audit trail | Must | US18 | S6, S8 |
| F12 | Demo mode: seed data and "Fictional data" banner | Must | US19 | All |

### 4.2 Claim types and the documents they need

| Policy type | Claim type | Documents required to submit | Documents suggested |
|-|-|-|-|
| Motor | Accident | At least 1 Quote **or** Invoice, and at least 1 Photo of damage | Police report (if another party or injury) |
| Motor | Theft or hijacking | Police report (SAPS case number required) | Invoice or proof of ownership for extras |
| Motor | Windscreen | At least 1 Quote **or** Invoice | Photo of damage |
| Household | Building damage | At least 1 Quote **or** Invoice, and at least 1 Photo of damage | Other |
| Household | Contents loss or damage | At least 1 Invoice or Quote (replacement) | Police report (if theft), Photo |

> Owner to confirm (Q1): these rules reflect typical South African short-term insurer practice. The owner, who has insurance industry experience, should correct them.

### 4.3 Claim status life cycle

```mermaid
stateDiagram-v2
    [*] --> Draft: Policyholder starts a claim
    Draft --> Submitted: Policyholder submits (claim number given)
    Draft --> [*]: Policyholder deletes draft
    Submitted --> InReview: Assessor starts review
    Submitted --> Withdrawn: Policyholder withdraws
    InReview --> MoreInfoNeeded: Assessor requests more info (comment required)
    MoreInfoNeeded --> InReview: Policyholder replies (comment and/or documents)
    MoreInfoNeeded --> Withdrawn: Policyholder withdraws
    InReview --> Approved: Assessor approves (comment and approved amount)
    InReview --> Rejected: Assessor rejects (reason and comment required)
    Approved --> [*]
    Rejected --> [*]
    Withdrawn --> [*]
```

| Status | Shown to Policyholder as | Who moves it on | Allowed next Status |
|-|-|-|-|
| Draft | "Draft" | Policyholder | Submitted (or deleted) |
| Submitted | "Submitted: waiting for an assessor" | Assessor (starts review) or Policyholder (withdraws) | In review, Withdrawn |
| In review | "In review" | Assessor | More info needed, Approved, Rejected |
| More info needed | "Action needed: more information requested" | Policyholder (replies or withdraws) | In review, Withdrawn |
| Approved | "Approved" | none (final) | none |
| Rejected | "Rejected" | none (final) | none |
| Withdrawn | "Withdrawn by you" | none (final) | none |

Any change not in this table is refused by the API with `409 Conflict` (BR4).

### 4.4 Business rules

| ID | Rule |
|-|-|
| BR1 | A Claim belongs to exactly one Policy owned by the signed-in Policyholder. The Policy must be **Active**, and the Claim type must match the Policy type (Motor claim types need a Motor policy, Household claim types need a Household policy). |
| BR2 | The Incident date must not be in the future and must fall inside the Policy's cover period (start date to end date, inclusive). If the Incident date is more than **30 days** before submission, the Policyholder sees the notice "You are reporting this more than 30 days after it happened. Your claim can still be submitted, but the assessor may ask why it was reported late." and the Claim is flagged **Late notification** for the Assessor. The claim is not blocked. (Q1) |
| BR3 | A Claim number is given only when a Claim is submitted, in the format `CS-YYYY-NNNNNN` (year of submission, 6-digit running number). It never changes and is never reused. Drafts show "Draft" instead. |
| BR4 | Status changes follow Section 4.3 only. The API checks the current Status and the user's role before every change. |
| BR5 | A Policyholder can edit a Claim only while it is in **Draft**. In **More info needed** they can only add a reply comment and new Supporting documents. Submitted documents can never be deleted or replaced, only added to. |
| BR6 | Every Decision needs a comment of at least 10 characters. **Reject** also needs a reason from the list: Not covered by policy, Incident outside cover period, Excess higher than loss, Insufficient documents, Suspected misrepresentation, Other. **Approve** also needs an Approved amount above R0 and no higher than the Sum insured. |
| BR7 | Amount payable = Approved amount minus the **Applicable excess** (the Glass excess for Windscreen claims, otherwise the Policy's Excess), rounded to the cent, and never less than R0. Screens that show the excess for a Claim (S5, S6, M4) show the Applicable excess and name it ("Your glass excess" or "Your excess"). If the Approved amount is at or below the Applicable excess, the screen warns the Assessor: "The approved amount is not more than the excess. Nothing will be payable." |
| BR8 | Supporting documents: PDF, JPG, JPEG or PNG only; at most **10 MB** each; at most **10 files** per Claim. The API checks the real file type from the file's content (its first bytes), not just the name. Files are stored in a **private** Azure Blob container and opened only through a short-lived link (valid 5 minutes) that the API creates after checking permission. |
| BR9 | Extraction runs only on documents of type **Invoice** or **Quote**. It returns Suggested fields: supplier name, document date, total amount (rand, VAT inclusive) and description, each with a confidence score from 0 to 1. Suggested fields are shown labelled "Suggested by AI. Please check". The Policyholder must **confirm or correct each field** before the Claim can be submitted. Both the suggested value and the confirmed value are stored. |
| BR10 | A Suggested field with confidence **below 0.80** is highlighted as "Low confidence. Please check carefully". On S8 the Assessor sees, for every field, the suggested value, the confirmed value and the confidence. Where the Policyholder changed a suggestion, it is marked "Changed by policyholder". |
| BR11 | AI never changes a Claim's Status, never makes a Decision, and never writes a Confirmed field. Only people's actions do. |
| BR12 | Every change to a Claim (created, submitted, review started, more info requested, reply added, document added, decided, withdrawn) writes one **Claim event**: who (user id and role), when (UTC, shown in South African time), from Status, to Status and the comment. Claim events can never be edited or deleted, through the app or the API. |
| BR13 | Permissions are enforced by the API on every request: a Policyholder can only read and change their own Policies, Claims, documents and events; an Assessor can read all Claims and only make the changes in Section 4.3; nobody signed out can read anything except the landing page. Asking for another person's Claim returns `404 Not found` (not `403`), so the API does not reveal that the Claim exists. |
| BR14 | An account has exactly one role: Policyholder or Assessor. Roles come from Entra External ID **app roles** in the signed-in token, and the API checks them. |
| BR15 | The Claimed amount must be more than R0 and no more than the Policy's Sum insured. Amounts are stored in **cents** as whole numbers so rounding cannot cause errors. |
| BR16 | **Possible duplicate:** if the same Policy already has a Claim that is not Withdrawn or Rejected with the same Incident date, the Policyholder is warned "You already have a claim for this policy on this date (claim number). Are you sure this is a different incident?" and the new Claim is flagged **Possible duplicate** for the Assessor. It is not blocked. |
| BR17 | If Extraction fails, times out (20 seconds) or the AI service is switched off, the Policyholder sees "We couldn't read this document automatically. Please type the details yourself." and fills the fields by hand. A Claim is never blocked by the AI. |
| BR18 | Every screen shows the banner "Demo app: all people, policies and claims are fictional." All seed data uses clearly fictional names and the reserved example domain `example.com`. |
| BR19 | Free text (incident description, comments) is limited to 2 000 characters and shown as plain text, never as HTML. |
| BR20 | An Assessor must start the review (Submitted → In review) before deciding. The Assessor who starts the review becomes the **assigned assessor**. Another Assessor can take it over, and that writes a Claim event. |
| BR21 | Claims assistant (F10): it answers only about the signed-in Policyholder's own Claims and general policy terms. It cannot submit, change or withdraw anything, and every answer shows: "I'm an AI assistant. I can make mistakes. For decisions about your claim, your assessor's comments are what count." |

### 4.5 Notifications

In v1, notifications are in the app only:

- S2 shows a red "Action needed" badge on any Claim in **More info needed**.
- S7 shows the number of Claims in **Submitted** (new) next to the queue title.
- Email and SMS notifications are future scope (Section 14.5).

---

## 5. Accounts and sign-in

- Sign-in uses **Microsoft Entra External ID** (a customer identity tenant) with email and password or an email one-time code. ClaimSmart never sees or stores passwords.
- The React app signs in with MSAL (the Microsoft Authentication Library) using the authorization code flow with PKCE. The API checks each access token's signature, issuer, audience and expiry, then reads the `roles` claim (BR14).
- Two app roles: `Policyholder` and `Assessor`.
- **v1 has no public self sign-up.** Demo accounts are created in the Entra tenant and linked to seed data by their Entra object id (Q2). A "Try the demo" section on S1 lists the demo email addresses; the passwords are shared privately with reviewers, never in the repository.
- Session: tokens are kept in memory and session storage by MSAL, never in local storage. Signing out clears them and returns to S1.
- On first sign-in, the API creates the user's profile record from the token (name, email, role) if it does not exist.

Trade-offs of this choice (decided 01 Dec 2026):

| Option | Why not chosen |
|-|-|
| Own email/password with JWT in Express | We would write and maintain the password, reset and lockout security ourselves: more risk and less realistic for a bank |
| Static Web Apps built-in auth | Roles are given by invitation only, and sending the signed-in user to a separate App Service API needs the paid Standard plan |
| **Entra External ID (chosen)** | Microsoft-managed security, free up to 50 000 monthly active users, matches what banks and insurers use, demonstrates AZ-900 identity concepts. Cost: more set-up steps |

---

## 6. User stories, acceptance criteria and edge cases

### 6.1 Stories

| ID | Story | Acceptance criteria (Given / When / Then) |
|-|-|-|
| US1 | As a Policyholder, I want to sign in securely so that only I can see my claims. | AC1: Given I am signed out, when I choose "Sign in" on S1, then I go to the Entra sign-in page and after signing in I land on S2. AC2: Given I am signed in, when I choose "Sign out", then I return to S1 and the back button does not show my data. |
| US2 | As an Assessor, I want to land on the claims queue when I sign in, so that I start work straight away. | AC1: Given I sign in with the Assessor role, then I land on S7. AC2: Given I am an Assessor, when I open a Policyholder route (e.g. `/claims/new`), then I see S11 "You don't have access to this page". |
| US3 | As a Policyholder, I want to see my policies and claims in one place. | AC1: Given I have Policies, when I open S2, then I see each Policy's type, number, insured item, cover dates and Excess. AC2: Then I see my Claims, newest first, each with Claim number (or "Draft"), type, Incident date, Claimed amount and Status. AC3: Given a Claim is in More info needed, then it shows the "Action needed" badge. AC4: Given I have no Claims, then I see "You haven't made any claims yet." and "Start a claim". |
| US4 | As a Policyholder, I want to start a claim against the right policy. | AC1: Given I choose "Start a claim", when I pick a Policy, then only the Claim types for that Policy type are offered (BR1). AC2: Given a Policy is not Active, then it is shown but cannot be chosen, with "This policy is not active". |
| US5 | As a Policyholder, I want to describe what happened. | AC1: Given I enter an Incident date in the future or outside the cover period, then I see the matching error and cannot continue (BR2). AC2: Given the date is more than 30 days ago, then I see the late-notification notice and can continue. AC3: Given I leave the page, then my Draft is saved and I can continue later from S2. AC4: Given a possible duplicate, then I see the BR16 warning. |
| US6 | As a Policyholder, I want to upload my invoice, quote and photos from my phone. | AC1: Given I choose a PDF, JPG or PNG up to 10 MB, when I upload it and pick its document type, then it appears in the list with a progress bar and then a tick. AC2: Given a file of another type or over 10 MB, then it is refused with the exact message in Section 12.2. AC3: Given I already have 10 files, then "Add document" is disabled with "You can add up to 10 documents." |
| US7 | As a Policyholder, I want the app to read my invoice or quote so that I don't retype the details. | AC1: Given I upload an Invoice or Quote, then within 20 seconds I see the four Suggested fields with "Suggested by AI. Please check". AC2: Given a field has confidence below 0.80, then it shows "Low confidence. Please check carefully". AC3: Given Extraction fails, then I see the BR17 message and empty fields to fill in. |
| US8 | As a Policyholder, I want to confirm or correct each suggested field. | AC1: Given suggestions are shown, then each field has "Confirm" and an edit box. AC2: Given I have not confirmed every field of every Invoice and Quote, then "Continue to review" is disabled and says why. AC3: Given I change a value, then it is saved as Confirmed and the suggested value is kept for the Assessor. |
| US9 | As a Policyholder, I want to check everything before I submit. | AC1: Given I am on S5, then I see the Policy, Incident, documents, Confirmed fields, Claimed amount, Excess and the declaration checkbox "I confirm the information I've given is true and complete." AC2: Given required documents for the Claim type are missing (Section 4.2), then "Submit claim" is disabled and lists what is missing. AC3: Given I submit, then I see the Claim number and "Your claim has been submitted." and the Status is Submitted. |
| US10 | As a Policyholder, I want to see my claim's progress. | AC1: Given I open a Claim on S6, then I see the Status, a timeline of Claim events (status changes and Assessor comments only) and my documents. AC2: Given the Claim is Approved, then I see the Approved amount, the Excess and the Amount payable. AC3: Given it is Rejected, then I see the reason and the comment. |
| US11 | As a Policyholder, I want to reply when the assessor asks for more information. | AC1: Given the Claim is More info needed, when I open M3, add a comment and/or documents and choose "Send reply", then the Status becomes In review and a Claim event is written. AC2: Given I send an empty reply (no comment and no document), then I see "Add a comment or a document before sending." |
| US12 | As a Policyholder, I want to withdraw a claim I no longer need. | AC1: Given the Claim is Submitted or More info needed, when I confirm M2, then the Status becomes Withdrawn. AC2: Given it is In review, Approved or Rejected, then "Withdraw claim" is not shown and the API refuses it. |
| US13 | As an Assessor, I want a queue I can filter so that I work on the right claims first. | AC1: Given I open S7, then I see all non-Draft Claims, oldest Submitted first, with Claim number, Policyholder name, Claim type, Incident date, Claimed amount, flags, Status, assigned assessor and days since submitted. AC2: When I filter by Status, Claim type or "Assigned to me", then only matching Claims show and the filter stays in the web address. AC3: Given more than 20 Claims, then the list pages 20 at a time. |
| US14 | As an Assessor, I want to see the document next to the extracted data. | AC1: Given I open a Claim on S8, then the left panel shows the selected document (PDF or image) and the right panel shows the Suggested value, Confirmed value and confidence for each field (BR10). AC2: Then flags (Late notification, Possible duplicate, Low confidence, Changed by policyholder) are shown at the top. |
| US15 | As an Assessor, I want to start a review and record a decision. | AC1: Given the Claim is Submitted, when I choose "Start review", then it becomes In review and I am the assigned assessor. AC2: Given it is In review, when I choose Approve, Reject or Request more info in M4 and fill the required fields (BR6), then the Status changes and a Claim event is written. AC3: Given a required field is missing, then the decision is not saved and the field shows its error. |
| US16 | As an Assessor, I want to see what the policyholder will be paid. | AC1: Given I enter an Approved amount, then M4 shows the Excess and the Amount payable (BR7) before I confirm. |
| US17 | As a Policyholder, I want to ask a chat assistant about my claim in plain English. (Could) | AC1: Given I ask "What's the status of my claim?", then the answer uses my real Claim data. AC2: Given I ask about another person's claim, then it says it can only discuss my own claims. AC3: Every answer shows the BR21 disclaimer. |
| US18 | As an Assessor, I want a full audit trail. | AC1: Given any change to a Claim, then a Claim event is written (BR12). AC2: Given I open S8, then I see every Claim event in time order. |
| US19 | As a reviewer of the portfolio, I want realistic demo data so that I can try the app straight away. | AC1: Given the seed script runs, then it creates the demo Policyholders, Assessors, Policies, Claims in every Status and sample documents in Section 8.4. AC2: The BR18 banner shows on every screen. |

### 6.2 Edge cases

| ID | Situation | What happens |
|-|-|-|
| E1 | The token expires while filling in a Claim | MSAL renews it silently; if that fails, the Draft is already saved and the user is asked to sign in again, then returns to the same step |
| E2 | Two Assessors start the same review at the same moment | The API updates only if the Status is still Submitted; the second Assessor sees "Another assessor has just started this review." |
| E3 | A Policyholder withdraws while the Assessor is deciding | Whichever action reaches the API first wins; the other sees "This claim has changed. Please refresh." (`409`) |
| E4 | The uploaded file is renamed (e.g. a `.exe` named `.pdf`) | Refused by the content check (BR8) |
| E5 | A photo is uploaded as an Invoice | Extraction returns low or empty values; the user fills them in (BR17) |
| E6 | The invoice is in a foreign currency | The amount field is shown with "Please check the currency. ClaimSmart uses rand (R) only." and the user confirms a rand value |
| E7 | The Policy expires after the Incident but before submission | Allowed: what counts is the Incident date (BR2) |
| E8 | The network drops during an upload | The file shows "Upload failed. Try again." with a retry button; the Draft is not lost |
| E9 | A Policyholder opens another person's Claim by changing the web address | `404` and S11 "We couldn't find that claim." (BR13) |
| E10 | The AI service region is not available or the key is wrong | Extraction is switched off by the server; BR17 applies; an error is logged in Application Insights without any document content |

---

## 7. User flows and navigation map

### 7.1 Main flows

**Flow A: Policyholder submits a windscreen claim**

1. S1 → "Sign in" → Entra sign-in → S2.
2. S2 → "Start a claim" → S3: choose Motor policy → Claim type "Windscreen" → Incident date, place, description → "Save and continue" (Draft saved).
3. S4: "Add document" → choose the glass company's quote → type "Quote" → upload → Extraction → suggested fields shown → confirm or correct each → "Continue to review".
4. S5: check everything → tick the declaration → "Submit claim" → Claim number shown → "Back to my claims" → S2.

**Flow B: Assessor decides a claim**

1. S1 → "Sign in" → S7 (queue, filter "Submitted").
2. Open a Claim → S8 → "Start review" → compare document and fields → "Make a decision" → M4 → Approve with amount and comment → confirm → S8 shows Approved → "Back to queue".

**Flow C: More information loop**

1. Assessor on S8 → M4 "Request more info" with comment "Please upload a photo of the damage." → Status More info needed.
2. Policyholder S2 → "Action needed" badge → S6 → "Reply" → M3 → add a photo and a comment → "Send reply" → Status In review.
3. Assessor sees the new Claim event and document on S8 and decides.

### 7.2 Navigation map

```mermaid
flowchart LR
    S1[S1 Landing / sign in] -->|Policyholder| S2[S2 My policies and claims]
    S1 -->|Assessor| S7[S7 Claims queue]
    S2 --> S3[S3 New claim: policy and incident]
    S3 --> S4[S4 Documents and AI extraction]
    S4 --> M1[M1 Document preview]
    S4 --> S5[S5 Review and submit]
    S5 --> S6[S6 Claim details]
    S2 --> S6
    S6 --> M2[M2 Withdraw confirmation]
    S6 --> M3[M3 Reply to more info]
    S2 --> S9[S9 Claims assistant - Could]
    S7 --> S8[S8 Claim review]
    S8 --> M4[M4 Decision]
    S8 --> M1
    S2 -.->|wrong role or bad link| S11[S11 Not found / no access]
    S7 -.-> S11
```

| Route | Screen | Who |
|-|-|-|
| `/` | S1 | Everyone (signed-in users are sent to their home screen) |
| `/policyholder` | S2 | Policyholder |
| `/claims/new` and `/claims/:id/edit/incident` | S3 | Policyholder (own Draft) |
| `/claims/:id/edit/documents` | S4 | Policyholder (own Draft) |
| `/claims/:id/edit/review` | S5 | Policyholder (own Draft) |
| `/claims/:id` | S6 | Policyholder (own) |
| `/assistant` | S9 | Policyholder |
| `/assessor` | S7 | Assessor |
| `/assessor/claims/:id` | S8 | Assessor |
| anything else | S11 | Everyone |

---

## 8. Screens

### 8.1 Screen inventory

| ID | Name | Main user | Design width | Feature |
|-|-|-|-|-|
| S1 | Landing and sign in | Visitor | 360 and 1280 | F1, F12 |
| S2 | My policies and claims | Policyholder | 360 | F2 |
| S3 | New claim: policy and incident (step 1 of 3) | Policyholder | 360 | F3 |
| S4 | Documents and AI extraction (step 2 of 3) | Policyholder | 360 | F4, F5 |
| S5 | Review and submit (step 3 of 3) | Policyholder | 360 | F6 |
| S6 | Claim details and timeline | Policyholder | 360 | F7, F11 |
| S7 | Claims queue | Assessor | 1280 | F8 |
| S8 | Claim review (document side by side) | Assessor | 1280 | F9, F11 |
| S9 | Claims assistant | Policyholder | 360 | F10 (Could) |
| S10 | Style guide and components (design only) | n/a | both | All |
| S11 | Not found / no access | Everyone | 360 and 1280 | F1 |
| M1 | Document preview | Both | both | F4, F9 |
| M2 | Withdraw claim confirmation | Policyholder | 360 | F7 |
| M3 | Reply to "More info needed" | Policyholder | 360 | F7 |
| M4 | Assessor decision | Assessor | 1280 | F9 |

**States that every data screen must show:** Normal, Loading (skeleton placeholders), Empty (where a list can be empty), Error ("Something went wrong on our side. Please try again." with "Try again") and Offline banner ("You're offline. Changes will be saved when you reconnect." Drafts only; submit is disabled offline).

### 8.2 Screen specifications

#### S1 Landing and sign in
- **Purpose:** explain ClaimSmart in one look and let users sign in.
- **Content:** Fictional-data banner (BR18); logo "ClaimSmart"; heading "Claims made simple. Decisions made by people."; three short points: "Submit a claim from your phone in minutes", "AI reads your invoice so you don't retype it", "A real assessor reviews every claim"; primary button "Sign in"; section "Try the demo" listing the demo accounts by role (email only); footer links "How we use AI" (opens the Responsible AI summary) and "Privacy".
- **States:** Normal; Signing in (button shows "Signing in…" and is disabled); Sign-in error ("We couldn't sign you in. Please try again.").

#### S2 My policies and claims (Policyholder home)
- **Content:** header with logo, name, "Sign out"; greeting "Hello, Lerato"; card "My policies": each Policy shows type icon, policy number, insured item (e.g. "2019 VW Polo · CA 123-456"), cover period, Excess; section "My claims": list per US3; primary button "Start a claim"; link "Ask the claims assistant" (only if F10 is built).
- **States:** Normal; Loading; Empty claims (US3 AC4); No policies ("You don't have any active policies. Please contact your insurer."); Error; Offline.

#### S3 New claim: policy and incident (step 1 of 3)
- **Content:** step indicator "Step 1 of 3: What happened"; Policy picker (radio cards); Claim type (radio, filtered by Policy type, BR1); Incident date (date picker, BR2); Incident time (optional); Place (suburb/town, text); "What happened?" (textarea, 2 000 characters, counter); for Theft or hijacking: "SAPS case number" (required); buttons "Save and continue" and "Save draft and exit".
- **States:** Normal; Validation errors (inline under each field + summary at top); Late-notification notice (BR2); Possible-duplicate warning (BR16); Saving; Error; Offline.

#### S4 Documents and AI extraction (step 2 of 3)
- **Content:** step indicator "Step 2 of 3: Documents"; list "Documents needed for this claim" from Section 4.2 with ticks as they are added; "Add document" (file picker, camera allowed on phones) and document type select; for each uploaded file: thumbnail or PDF icon, name, size, type, "Preview" (M1), and for Invoice/Quote an **extraction card**: status "Reading your document…" → four fields (Supplier, Document date, Total amount (R), Description), each with value, "Suggested by AI. Please check" label, confidence shown as "High / Medium / Low", a "Confirm" button and an edit box; buttons "Continue to review" and "Back".
- **States:** Normal; No documents yet ("Add your first document"); Uploading (progress); Upload failed; Extracting; Extraction done; Low confidence (BR10); Extraction failed (BR17); File refused (BR8); Max files reached; Offline.

#### S5 Review and submit (step 3 of 3)
- **Content:** step indicator "Step 3 of 3: Review"; summary cards with "Edit" links back to S3/S4: Policy, Incident, Documents, Confirmed amounts; "Claimed amount" (sum of Confirmed totals, editable down only with a reason); "Your excess: R x. This is the amount you pay yourself."; flags notice if any (late, duplicate); declaration checkbox (US9); "Submit claim".
- **States:** Normal; Missing documents (US9 AC2); Submitting; Submitted success (Claim number large, "Your claim has been submitted. We'll show updates here."); Error; Offline (Submit disabled).

#### S6 Claim details and timeline (Policyholder)
- **Content:** Claim number and Status chip; "Action needed" panel when More info needed, with the Assessor's comment and "Reply" (M3); summary (Policy, Incident, Claimed amount); outcome panel when Approved (Approved amount, Excess, Amount payable) or Rejected (reason, comment); documents list (Preview); timeline of Claim events visible to the Policyholder; "Withdraw claim" (M2) when allowed (US12).
- **States:** Normal for each Status; Loading; Not found (S11); Error; Offline.

#### S7 Claims queue (Assessor home)
- **Content:** header with logo, assessor name, "Sign out"; title "Claims queue" with count of Submitted; summary tiles: Submitted, In review, More info needed, Decided this week; filters: Status (multi), Claim type, "Assigned to me", search by Claim number; table per US13 AC1, sortable by days since submitted and amount; flags as small labelled chips (colour + icon + word); pagination.
- **States:** Normal; Loading; Empty ("No claims match these filters." + "Clear filters"); Error; Offline.

#### S8 Claim review (Assessor)
- **Content:** top bar: Claim number, Status, Policyholder name, Policy number, assigned assessor, flags; primary action "Start review" (if Submitted) or "Make a decision" (if In review, opens M4); **left panel:** document viewer with a tab per document (PDF pages or image, zoom); **right panel:** Policy summary (cover period, Sum insured, Excess), Incident details, **Extraction comparison table** (field, Suggested by AI, Confirmed by policyholder, confidence, "Changed by policyholder" marker), Claimed amount; **bottom:** full audit trail (BR12). On screens narrower than 1024 px the panels stack.
- **States:** Normal for each Status; Taken by another assessor (E2); Loading; Error; Offline; Decided (read-only, outcome shown).

#### S9 Claims assistant (Could, F10)
- **Content:** title "Claims assistant"; disclaimer (BR21); suggested questions "What's the status of my claim?", "What is an excess?", "Why was more information requested?"; chat messages; text box and "Send".
- **States:** Normal; Thinking ("Thinking…"); Error ("The assistant isn't available right now. Your claim details are on 'My claims'."); Switched off (screen hidden).

#### S11 Not found / no access
- **Content:** "We couldn't find that page." or "You don't have access to this page."; button to the user's home screen.

#### M1 Document preview
- Full-size image or PDF, document type, file name, upload date, "Close". Opened with a 5-minute link (BR8). States: Loading; "This link has expired. Please close and open the document again."

#### M2 Withdraw claim confirmation
- "Withdraw claim CS-…?" / "You won't be able to undo this. If you need to claim again, you'll have to start a new claim." / buttons "Withdraw claim" (danger) and "Keep my claim".

#### M3 Reply to "More info needed"
- Shows the Assessor's request; comment box; "Add document"; "Send reply" (US11).

#### M4 Assessor decision
- Choice: Approve / Reject / Request more info (radio cards). Approve: Approved amount (R), live "Excess" and "Amount payable" (BR7), comment. Reject: reason select (BR6), comment. Request more info: comment (what is needed). Buttons "Confirm decision" and "Cancel". Confirmation text: "Decisions can't be changed after you confirm."

### 8.3 Shared components

Header (role-aware), Fictional-data banner, Button (primary, secondary, danger, link), TextField, TextArea with counter, Select, DatePicker, RadioCard, Checkbox, FileUpload with progress, StatusChip (one colour + icon + word per Status), FlagChip, StepIndicator, Card, Table with pagination, FilterBar, ExtractionField (value, label, confidence, Confirm, edit), DocumentViewer, Timeline, Modal, Toast, Skeleton, EmptyState, ErrorState, OfflineBanner, AmountDisplay (formats cents as "R 12 345,67", South African format).

### 8.4 Sample data set (all fictional)

| Kind | Records |
|-|-|
| Policyholders | Lerato Mokoena (`lerato.demo@example.com`): Motor (2019 VW Polo, Excess R5 000, Glass excess R1 000, Sum insured R220 000) + Household contents (Soweto, Excess R2 500, Sum insured R150 000). Sipho Ndlovu (`sipho.demo@example.com`): Household building (Durban, Excess R7 500, Sum insured R1 800 000). Anika Pretorius (`anika.demo@example.com`): Motor (2021 Toyota Corolla Cross), policy **Lapsed** (to test BR1) |
| Assessors | Johan van Wyk (`johan.assessor@example.com`), Naledi Khumalo (`naledi.assessor@example.com`) |
| Claims | At least one in every Status; one Late notification; one Possible duplicate; one with a Low-confidence field; one "Changed by policyholder" |
| Documents | 6 made-up invoices/quotes (glass quote, panel beater quote, plumber invoice, roof repair quote, TV replacement invoice, laptop invoice) from fictional suppliers such as "Demo Glass Fitment (Pty) Ltd", using fake VAT numbers, plus 4 generated damage photos with no people or number plates |

---

## 9. Design direction

### 9.1 Look and brand

- **Feeling:** calm, trustworthy, clear. A bank or insurer would be comfortable putting its name on it.
- **Colours** (final values are set in the Stitch style guide, Phase 3): deep navy for brand and headers; teal as the action colour; neutral greys for surfaces; status colours (blue Submitted, amber More info needed, purple In review, green Approved, red Rejected, grey Draft/Withdrawn), always with an icon and a word, never colour alone.
- **Typography:** Inter (self-hosted), base size 16 px (1 rem); numbers in tables use tabular figures so amounts line up.
- **AI marking:** every AI suggestion uses the same small "sparkle" icon and the label "Suggested by AI", so people always know what came from AI.

### 9.2 Platform rules

- Policyholder screens: mobile-first, 360 px, one column, sticky primary button at the bottom.
- Assessor screens: desktop-first, 1280 px, two panels on S8.
- Touch targets at least 44 × 44 px.

### 9.3 Accessibility (WCAG 2.2 AA)

- Colour contrast at least 4.5:1 for text; focus outline always visible.
- Every form field has a visible label; errors are announced to screen readers and listed at the top of the form.
- Status and flags use colour + icon + word.
- The app works with keyboard only, and the document viewer has a text alternative (file name, type and the Confirmed fields).
- Text sizes in rem so the browser's text size setting works.

---

## 10. Data model

Database: **Azure Cosmos DB for MongoDB**, accessed with Mongoose. Money is stored in cents (whole numbers). Dates are stored in UTC.

```mermaid
erDiagram
    USER ||--o{ POLICY : owns
    POLICY ||--o{ CLAIM : "claimed under"
    USER ||--o{ CLAIM : submits
    CLAIM ||--o{ DOCUMENT : has
    DOCUMENT ||--o| EXTRACTION : "read by AI"
    CLAIM ||--o{ CLAIM_EVENT : "audit trail"
```

### 10.1 Collections

**users**

| Field | Type | Rules |
|-|-|-|
| `_id` | ObjectId | |
| `entraObjectId` | string | Unique, from the token `oid` claim |
| `role` | `"Policyholder"` \| `"Assessor"` | From the token `roles` claim, one only (BR14) |
| `fullName`, `email` | string | From the token |
| `createdAt`, `lastSignInAt` | Date | |

**policies**

| Field | Type | Rules |
|-|-|-|
| `_id` | ObjectId | |
| `policyNumber` | string | Unique, e.g. `MOT-100234` |
| `ownerId` | ObjectId → users | Index |
| `type` | `"Motor"` \| `"Household"` | |
| `status` | `"Active"` \| `"Lapsed"` \| `"Cancelled"` | |
| `coverStart`, `coverEnd` | Date | |
| `sumInsuredCents`, `excessCents` | integer | > 0 |
| `glassExcessCents` | integer | Motor policies only, required, ≥ 0 and not more than `excessCents` |
| `insuredItem` | object | Motor: `{ make, model, year, registration }`; Household: `{ address, cover: "Building" \| "Contents" }` |

**claims**

| Field | Type | Rules |
|-|-|-|
| `_id` | ObjectId | |
| `claimNumber` | string \| null | Unique when set (BR3) |
| `policyId`, `policyholderId` | ObjectId | Index on `policyholderId` |
| `claimType` | enum | Section 1.7 |
| `status` | enum | Section 4.3; index |
| `incident` | object | `{ date, time?, place, description, sapsCaseNumber? }` |
| `claimedAmountCents` | integer | BR15 |
| `flags` | string[] | `LateNotification`, `PossibleDuplicate`, `LowConfidence`, `ChangedByPolicyholder` |
| `assignedAssessorId` | ObjectId \| null | BR20 |
| `decision` | object \| null | `{ outcome, reason?, comment, approvedAmountCents?, amountPayableCents?, decidedBy, decidedAt }` |
| `version` | integer | Optimistic concurrency for E2, E3 |
| `createdAt`, `submittedAt`, `updatedAt` | Date | |

**documents**

| Field | Type | Rules |
|-|-|-|
| `_id` | ObjectId | |
| `claimId` | ObjectId | Index |
| `docType` | `Invoice` \| `Quote` \| `Photo` \| `PoliceReport` \| `Other` | |
| `blobName` | string | Random name in the private container; never the user's file name |
| `originalFileName`, `mimeType`, `sizeBytes`, `sha256` | | BR8 |
| `uploadedBy`, `uploadedAt` | | |
| `extraction` | object \| null | `{ status: "Pending" \| "Done" \| "Failed" \| "Skipped", fields: [{ name, suggestedValue, confidence, confirmedValue, confirmedAt, changedByPolicyholder }], modelId, analysedAt }` |

**claimEvents** (insert only, BR12)

| Field | Type |
|-|-|
| `_id`, `claimId` (index), `actorId`, `actorRole`, `action`, `fromStatus`, `toStatus`, `comment`, `visibleToPolicyholder` (boolean), `createdAt` |

> Decided 01 Dec 2026 (Q3): **Azure Cosmos DB for MongoDB (RU)** with the lifetime free tier (first 1 000 RU/s and 25 GB free, one free account per subscription) in South Africa North. The vCore offering (now called Azure DocumentDB) was rejected: its free tier is not offered in South Africa North and does not support Microsoft Entra ID. Cosmos-specific rules (explicit indexes, shared throughput) are in `docs/IMPLEMENTATION_PLAN.md` Section 8.2.

---

## 11. Tech stack and architecture

### 11.1 Tech stack

| Part | Choice | Why |
|-|-|-|
| Language | TypeScript (frontend and API) | Catches mistakes early; one shared set of types for Claim data |
| Frontend | React + Vite + Tailwind CSS | Owner's stack; fast builds; design tokens in Tailwind |
| Frontend hosting | Azure Static Web Apps (Free plan) | Free, global, HTTPS by default, GitHub deploys |
| API | Node.js + Express | Owner's stack |
| API hosting | Azure App Service (Linux, Free F1 or Basic B1) | Simple PaaS hosting; shows AZ-900 compute concepts |
| Database | Azure Cosmos DB for MongoDB (RU), lifetime free tier, South Africa North | Inside Azure (one bill, one resource group); data stays in South Africa; MongoDB code with Mongoose |
| Files | Azure Blob Storage (private container) | Cheap, secure, short-lived SAS links |
| AI extraction | Azure Content Understanding in Microsoft Foundry (`prebuilt-invoice` analyser), Sweden Central | AI-901 skill; reads South African invoices flexibly because it uses a GPT model; needs model deployments that are paid per use |
| Chat (Could) | A model deployed in Microsoft Foundry | AI-901 generative AI skill |
| Sign-in | Microsoft Entra External ID + MSAL | Section 5 |
| Secrets | App Service settings → Azure Key Vault later; managed identity where possible | No secrets in code |
| Monitoring | Application Insights | Errors, response times, a dashboard |
| Tests | Vitest, React Testing Library, Supertest, Playwright, axe | Same as Diabetes Companion SA, so the owner already knows them |
| CI/CD | GitHub Actions | Tests on every pull request; deploy on merge (Phase 5) |

> **Azure SDKs change often.** Package names, versions and set-up code for Azure and Foundry are **not** fixed in this PRD. They are checked against the current official Microsoft documentation in Phase 2 and before each Azure integration, and each integration sits behind a small service module (`extractionService`, `storageService`) with a **mock** version used first.

### 11.2 Architecture

```mermaid
flowchart LR
    U[Policyholder / Assessor browser] -->|HTTPS| SWA[Azure Static Web Apps<br/>React + Tailwind]
    U -->|Sign in| ENTRA[Microsoft Entra External ID]
    SWA -->|HTTPS + access token| API[Azure App Service<br/>Node.js / Express API]
    API -->|validate token, roles| ENTRA
    API --> DB[(Azure Cosmos DB<br/>for MongoDB)]
    API -->|upload, SAS links| BLOB[(Azure Blob Storage<br/>private container)]
    API -->|analyse invoice/quote| CU[Azure Content Understanding<br/>Microsoft Foundry]
    API -.->|Could: chat| LLM[Foundry model deployment]
    API --> AI[Application Insights]
    SWA --> AI
```

The browser never talks to the database, Blob Storage or the AI service directly. Only the API does, after checking the token and role. This is what makes BR13 enforceable.

### 11.3 Region

- Target region: **South Africa North** (Johannesburg) for the resource group, App Service, Cosmos DB and Blob Storage, to keep data in South Africa.
- Azure Content Understanding is **not offered in South Africa North** (Microsoft Learn region list, checked 01 Dec 2026). Decision (Q4): the Foundry resource for Content Understanding is in **Sweden Central**, and documents are sent there **only to be read**. Everything that stores data stays in South Africa North. Only fictional documents are ever sent.
- Alternatives considered: Azure Document Intelligence (South Africa North not officially confirmed, and its invoice model does not list South African English or ZAR); a GPT model with a Global Standard deployment from South Africa North (stored data in South Africa, but processing can happen in any Azure region).
- The extraction code sits behind `extractionService`, so moving to a South African option later is a one-module change.

---

## 12. Quality, errors, security, privacy and cost

### 12.1 Quality requirements

| ID | Requirement |
|-|-|
| Q-1 | Policyholder pages load in under 3 seconds on a mid-range Android phone on 4G (Lighthouse mobile performance ≥ 80) |
| Q-2 | API responses (not counting AI) under 500 ms for 95% of requests in the demo |
| Q-3 | Extraction result shown within 20 seconds, or the BR17 fallback |
| Q-4 | WCAG 2.2 AA; no serious or critical axe violations |
| Q-5 | Automated test coverage of the API at least 80% of lines; every business rule and permission rule has a test |
| Q-6 | Works in the latest Chrome, Edge, Firefox and Safari, and Chrome on Android |

### 12.2 Error messages (exact wording)

| Situation | Message |
|-|-|
| Wrong file type | "This file type isn't allowed. Please upload a PDF, JPG or PNG." |
| File too big | "This file is bigger than 10 MB. Please upload a smaller file." |
| Too many files | "You can add up to 10 documents." |
| Incident date in the future | "The incident date can't be in the future." |
| Incident date outside cover | "This date is outside your policy's cover period (start to end)." |
| Amount too high | "The amount can't be more than your sum insured of R x." |
| Unconfirmed AI fields | "Please confirm or correct every suggested detail before you continue." |
| Session expired | "You've been signed out. Please sign in again. Your draft has been saved." |
| Changed by someone else | "This claim has changed. Please refresh." |
| Server error | "Something went wrong on our side. Please try again." |

### 12.3 Security

- **Secrets** only in environment variables (local `.env`, never committed) and App Service settings; `.env.example` lists names only; a secret scan runs in the check command and in CI.
- **Managed identity** for the API to reach Blob Storage (and Key Vault later) where the docs confirm it is supported, so there is no storage key at all.
- **Authorisation on the API** for every route: token validation → role check → ownership check (BR13, BR14). Tests prove Policyholder A cannot read or change Policyholder B's data, and a Policyholder cannot call Assessor routes.
- **Input validation** on every request body, query and parameter with a schema library (zod) shared by frontend and API; unknown fields rejected.
- **Uploads:** type by content, size limit, random blob names, private container, 5-minute read-only SAS links, no file is ever served from the API's own disk (BR8).
- **Headers and transport:** HTTPS only, Helmet security headers, CORS allowing only the Static Web Apps address, rate limiting on the API (e.g. 100 requests per minute per user, 10 uploads per minute).
- **Logging:** errors and request timings go to Application Insights; no document contents, amounts tied to names, or tokens are ever logged.
- **Dependencies:** `npm audit` in CI; Dependabot alerts on.

### 12.4 Privacy and POPIA

Even though all data is fictional, ClaimSmart is designed as if it handled real personal information under South Africa's Protection of Personal Information Act (POPIA), because that is what an insurer would require:

- **Minimum data:** only the fields in Section 10; no ID numbers, bank details or health information.
- **Purpose:** data is used only to process the Claim.
- **Access:** role-based, least privilege (Section 2.2).
- **Retention (design intent):** in a real deployment, claim records would be kept for the period the insurer's records policy and law require and then deleted; the demo can be reset by re-running the seed script.
- **AI processing:** documents are sent to Azure Content Understanding only to extract fields. Microsoft states that customer data sent to Azure AI services is not used to train its models (to be confirmed against the current Microsoft documentation in Phase 2, Q5).
- **Data residency:** see Section 11.3.

### 12.5 Cost

- Use free tiers wherever they exist: Static Web Apps Free, App Service F1 (or B1 if F1 cannot run the API), Cosmos DB lifetime free tier, Blob Storage (cents per GB), Content Understanding and its model deployments paid per use (demo volume only: cents), Entra External ID free tier, Application Insights free data allowance.
- Every resource is in **one resource group** with tags `project=claimsmart`, `env=demo`, `owner=refilwe`.
- A **budget alert** is set at R100 per month (Phase 5).
- `docs/DEPLOYMENT.md` ends with the one command that deletes the whole resource group.

---

## 13. Responsible AI

ClaimSmart follows Microsoft's six Responsible AI principles, which are also part of AI-901:

| Principle | What ClaimSmart does |
|-|-|
| **Fairness** | AI only reads documents. It never scores, ranks or judges people or claims, so it cannot treat groups of people differently in decisions. Decisions are made by Assessors with a recorded reason (BR6). |
| **Reliability and safety** | Every suggestion shows its confidence; low confidence is highlighted (BR10); failures fall back to manual entry (BR17); the claim never depends on the AI. |
| **Privacy and security** | Fictional data only; documents stay in a private container; only the API calls the AI service; no document content in logs (Section 12.3). |
| **Inclusiveness** | Plain language, mobile-first, accessible design (Section 9.3); manual entry is always possible for people whose documents the AI reads badly (handwritten, poor photos). |
| **Transparency** | Every AI value is labelled "Suggested by AI" with the same icon; the landing page links to "How we use AI"; the Assessor sees both the AI value and what the Policyholder confirmed. |
| **Accountability** | Human in the loop: a Policyholder confirms every field (BR9); only an Assessor decides (BR11); every action is in the audit trail with a named person (BR12). |

**Known limits of the AI (shown on "How we use AI"):**

- It can misread handwritten, blurry or unusual invoices.
- It may confuse the total with a subtotal, or VAT-exclusive with VAT-inclusive amounts.
- It does not check whether a document is genuine.
- The Claims assistant (F10) can give wrong answers; it only explains and never decides (BR21).

---

## 14. Assumptions, risks, open questions and milestones

### 14.1 Assumptions

1. The owner's Azure free account or credits cover the demo for the build period.
2. Azure Content Understanding's prebuilt invoice analyser can read typical South African invoices and quotes in English with rand amounts.
3. Reviewers will use the demo accounts; no public sign-up is needed in v1.
4. All users read English. Other South African languages are future scope.

### 14.2 Risks

| Risk | Impact | What we do |
|-|-|-|
| Azure SDK or service names change (e.g. Content Understanding is new) | Code breaks or examples are out of date | Check official docs before each integration; isolate behind service modules; mock first |
| AI service not available in South Africa North | Data leaves South Africa | Nearest supported region, fictional data only, documented (Q4) |
| Free tier limits (App Service F1 sleeps, CPU minutes) | Slow first load in demos | Accept for a portfolio; mention B1 in the README; warm up before interviews |
| Costs run on after the project | Unexpected bill | Budget alert, tags, one-command clean-up |
| Entra External ID set-up is complex | Delays Phase 4 | Build with a mock sign-in for local tests first; set-up steps written in DEPLOYMENT.md |
| People trust AI values without checking | Wrong amounts submitted | Confirm-every-field rule (BR9), labels and low-confidence highlights |

### 14.3 Open questions (owner to answer before or during Phase 2)

| # | Question | Default if not answered |
|-|-|-|
| Q1 | Are the claim types, required documents (4.2), the 30-day late-notification rule (BR2), reject reasons (BR6) and terms (assessor, excess, sum insured) right for SA short-term insurance? | **Confirmed by the owner 01 Dec 2026**, plus a separate Glass excess for Windscreen claims (BR7) |
| Q2 | Demo accounts only (no self sign-up) in v1? | Yes, demo accounts only |
| Q3 | Cosmos DB for MongoDB: request units (RU) free tier or vCore free tier, and is it offered in South Africa North? | **Answered 01 Dec 2026:** RU lifetime free tier, South Africa North (Section 10) |
| Q4 | Which region for Content Understanding if South Africa North is not supported? | **Answered 01 Dec 2026:** Sweden Central, for reading documents only (Section 11.3) |
| Q5 | Confirm Microsoft's current data-use statement for Azure AI services | Checked at build milestone B11 |
| Q6 | GitHub repository name and visibility | `claimsmart`, public |
| Q7 | Build the Claims assistant (F10)? | Only after all Must features are deployed |

### 14.4 Milestones (the build phases)

| Phase | What | Output |
|-|-|-|
| 1 | PRD | `docs/PRD.md`, `docs/BUSINESS.md` (this) |
| 2 | Implementation plan | `docs/IMPLEMENTATION_PLAN.md`, `CLAUDE.md` |
| 3 | Design prompts | `docs/STITCH_PROMPTS.md` → owner exports designs to `/design` |
| 4 | Build | Working app, mock extraction first, then real Content Understanding |
| 5 | Azure deployment | `docs/DEPLOYMENT.md`, live app, optional GitHub Actions |
| 6 | Portfolio polish | README with screenshots, Mermaid architecture, Responsible AI |

### 14.5 Future scope

Email/SMS/WhatsApp notifications; self sign-up with policy lookup; Afrikaans, isiZulu and other languages; broker view; payment instruction to finance (no bank details in v1); fraud signals for assessors (human-reviewed only); Key Vault for all secrets; Power BI claims dashboard.

---

## 15. Out of scope for v1

Everything in Section 3.3 (non-goals) and Section 14.5 (future scope), plus: admin screens for creating policies or users (done by the seed script and the Entra portal), editing a Decision after it is confirmed, partial payments, salvage and recoveries, third-party claims against the Policyholder, and multi-currency.

## 16. Glossary

| Term | Meaning |
|-|-|
| FNOL | First notice of loss: the first time the insurer hears about an incident. In ClaimSmart, this is submitting a Claim |
| Short-term insurance | South African term for non-life insurance such as motor and household (now "non-life insurance" under the Insurance Act 2017) |
| SAPS case number | The reference the South African Police Service gives when a crime is reported |
| Human in the loop | A person checks and approves every AI output before it has any effect |
| SAS link | Shared access signature: a time-limited web address that gives read access to one file in Blob Storage |
| Managed identity | An Azure identity for an app, so it can reach other Azure services without a password or key in the code |
| App role | A role (Policyholder, Assessor) defined in the Entra app registration and sent in the user's token |
| POPIA | Protection of Personal Information Act, South Africa's privacy law |
