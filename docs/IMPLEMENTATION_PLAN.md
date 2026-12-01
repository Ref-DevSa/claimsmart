# IMPLEMENTATION_PLAN.md: ClaimSmart

---

## 0. Plan details

| Field | Value |
|-|-|
| App name | ClaimSmart |
| Built from PRD version | v0.3 (`docs/PRD.md`) |
| Business case | `docs/BUSINESS.md` v0.1 |
| Screen designs | Google Stitch exports in `/design`, one folder per screen ID (e.g. `/design/S7-claims-queue/`), made from `docs/STITCH_PROMPTS.md` in Phase 3. Where a design disagrees with the PRD, **the PRD wins** (Section 7.3) |
| Plan version | v1.0 |
| Repository | https://github.com/Ref-DevSa/claimsmart (public, branch `main`) |
| Status | Ready for Phase 3 (designs). Build milestones B0 to B7 need no designs and can start before the designs are ready, if the owner says so |
| Last updated | 01 Dec 2026 |

### 0.1 How the project phases and the build milestones fit together

| Project phase (owner's brief) | Output | Stop and wait for |
|-|-|-|
| 1 PRD | `docs/PRD.md`, `docs/BUSINESS.md` | Done (01 Dec 2026) |
| 2 Implementation plan | this file, `CLAUDE.md` | "Start Phase 3" |
| 3 Design prompts | `docs/STITCH_PROMPTS.md` → owner exports to `/design` | "Designs are ready" |
| 4 Build | Build milestones **B0 to B12** (Section 13) | "Start B<number>" after each milestone |
| 5 Azure deployment | `docs/DEPLOYMENT.md`, live app, GitHub Actions | "Start Phase 6" |
| 6 Portfolio polish | `README.md` | Owner sign-off |
| (optional) | B13 Claims assistant (F10) | Only after Phase 5 |

Build milestones are named **B0 to B13** so they never clash with the modal IDs M1 to M4 in the PRD.

---

## 1. Start here (instructions for the coding agent)

Before writing any code:

1. Read `CLAUDE.md`, this whole file and `docs/PRD.md`.
2. Look at the screen designs in `/design` that the milestone needs (Section 7.3).
3. Check Section 18. If a clarification needed by this milestone is still **Open**, stop and ask the human.
4. Check the prerequisites in Section 4.2.
5. Read the Progress log (Section 17) to find the next unfinished milestone.
6. Start only the milestone the human names. Follow Section 2 at all times.

**Start prompt for a new session** (the human pastes this):

> You are a senior software developer building ClaimSmart from this repository. Read CLAUDE.md, docs/IMPLEMENTATION_PLAN.md, docs/PRD.md and the screens in /design before you write any code. Follow Section 1 (Start here) and Section 2 (Rules for the coding agent) exactly. Tell me where we are from the Progress log, then build the next unfinished milestone using TDD: failing tests first, then the code, then the full check. At the end of the milestone, explain why the code is written the way it is and how it helps users and the business, give me the manual checks and the suggested commit message, then STOP and wait for me to approve the commit and say "Start B<number>". If you need a screen design that is not in /design, stop and tell me the screen ID. If anything is unclear or missing, never guess: add it to Section 18 and ask me.

---

## 2. Rules for the coding agent (copy word for word, do not edit)

1. **One milestone at a time.** Only work on the milestone the human asked for. When its Definition of Done is complete, stop and wait for the human to say "Start B<number>".
2. **Test-driven development (TDD) for every task.** Follow the cycle in Section 12.1:
   - Write the test.
   - Run it and see it fail for the right reason.
   - Write the smallest code that makes it pass.
   - Run all tests.
   - Refactor while all tests still pass.
3. **Never cheat a test.** Never delete, skip, weaken or change a test just to make it pass. If you believe a test is wrong, stop and explain why to the human.
4. **Never break earlier work.** Every test from earlier milestones must still pass before a milestone is done.
5. **Build only what is planned.** Build only what is in this file and `docs/PRD.md`. Never build anything in Section 3.3 (Deferred).
6. **Ask, don't guess.** If anything is missing, unclear or contradictory, stop, add it to Section 18, and ask the human.
7. **Match the designs.** Every screen must match its design in `/design`: layout, order, labels, colours and spacing, with the corrections in Section 7.3. Use the design tokens in Section 7.1. Never hard-code colours, font sizes or spacing.
8. **Every state, every screen.** Each screen must handle every state listed for it in PRD Section 8.2.
9. **Exact wording.** Use the exact labels and messages from the PRD. Never invent wording.
10. **Security first.**
    - Never put secret keys in app code, logs, test files or Git.
    - Every permission rule in Section 9 must be enforced by the API, never only in the app.
    - Every permission rule must have a test.
11. **Human in the loop.** AI output is only ever a suggestion. No code path may let AI change a Status, make a Decision or write a Confirmed field (PRD BR9, BR11).
12. **Fake data only.** Seed data, fixtures and sample documents are clearly fictional (PRD BR18, Section 8.4).
13. **Check Azure docs first.** Never write Azure or Foundry SDK code from memory. Before any Azure integration, check the current official Microsoft documentation for package names, versions and client set-up, write the doc link and date in the Progress log, and keep the integration inside its service module (Section 5). If something cannot be verified, say so.
14. **Full check before "done".** Run `npm run check` (Section 4.3) before saying a milestone is done, then add a short summary of the results to the Progress log (Section 17).
15. **Explain the work.** At the end of every milestone, explain to the human: what changed, why the code is written that way (the decision and the other options), and how it helps policyholders, assessors and the insurer's business. Keep it short enough to repeat in an interview.
16. **Ask before committing and pushing.** After each milestone: tick its checkboxes, add a Progress log row, suggest the commit message given in the milestone, and **wait for the human's approval** before `git commit` and before `git push`.
17. **No surprise libraries.** Do not add, remove or upgrade any library or tool not listed in Section 4.1 without asking the human first.
18. **Stuck rule.** If the same problem is still failing after 3 attempts, stop and report: what you tried, the exact error, and what you need from the human.
19. **No surprise cloud resources or costs.** Never create, change or delete an Azure resource yourself. Give the human the command and let them run it.
20. **Clean code.** Follow the folder structure in Section 5. Use the PRD's key terms (Section 3.4) for names in code. Keep files small and focused.

---

## 3. Project summary and scope

### 3.1 Summary

ClaimSmart is a web app for South African motor and household insurance claims. Policyholders submit claims and documents from their phones. Azure Content Understanding suggests invoice and quote details, which the policyholder confirms. Assessors review claims side by side with the documents and make every decision, with a full audit trail. It is a portfolio project that demonstrates Azure hosting, identity, storage, database, AI and monitoring.

### 3.2 Features in scope

| ID | Feature | Priority | Milestone(s) |
|-|-|-|-|
| F1 | Sign-in and roles | Must | B3 (API), B8 (app), B11 (Entra) |
| F2 | My policies and my claims | Must | B4, B9 |
| F3 | New claim (Draft, Policy, Incident) | Must | B4, B9 |
| F4 | Supporting documents upload | Must | B5, B9 |
| F5 | AI extraction with human confirmation | Must | B6 (mock), B9, B11 (real) |
| F6 | Review and submit | Must | B4, B9 |
| F7 | Track a claim, reply, withdraw | Must | B4, B9 |
| F8 | Assessor claims queue | Must | B7, B10 |
| F9 | Assessor review and Decision | Must | B7, B10 |
| F10 | Claims assistant | Could | B13 (after Phase 5) |
| F11 | Audit trail | Must | B4, B7, B9, B10 |
| F12 | Demo mode: seed data and banner | Must | B2, B8 |

### 3.3 Deferred: do NOT build

Everything in PRD Sections 3.3, 14.5 and 15, in particular: payments or bank details; automatic decisions or fraud scores; email/SMS/WhatsApp notifications; self sign-up; admin screens; languages other than English; editing a Decision after it is confirmed; multi-currency; a message queue for extraction (Section 10.3 explains the simple version we build).

### 3.4 Key terms (use these names in code)

| PRD term | Code name |
|-|-|
| Policyholder / Assessor | `Role.Policyholder`, `Role.Assessor` |
| Policy | `Policy` |
| Claim / Claim number | `Claim`, `claimNumber` |
| Claim type | `ClaimType` (`MotorAccident`, `MotorTheft`, `MotorWindscreen`, `HouseholdBuilding`, `HouseholdContents`) |
| Status | `ClaimStatus` (`Draft`, `Submitted`, `InReview`, `MoreInfoNeeded`, `Approved`, `Rejected`, `Withdrawn`) |
| Supporting document | `ClaimDocument`, `DocType` (`Invoice`, `Quote`, `Photo`, `PoliceReport`, `Other`) |
| Extraction / Suggested field / Confirmed field | `Extraction`, `suggestedValue`, `confirmedValue` |
| Excess / Sum insured | `excessCents`, `sumInsuredCents` |
| Claimed / Approved amount / Amount payable | `claimedAmountCents`, `approvedAmountCents`, `amountPayableCents` |
| Decision | `Decision` (`Approve`, `Reject`, `RequestMoreInfo`) |
| Claim event | `ClaimEvent` |
| Flags | `ClaimFlag` (`LateNotification`, `PossibleDuplicate`, `LowConfidence`, `ChangedByPolicyholder`) |

---

## 4. Tech stack, prerequisites and commands

### 4.1 Stack

Exact installed versions are recorded in the Progress log at B0. Azure packages are re-checked against Microsoft docs at the start of B11 (Rule 13).

| Area | Library / tool | Purpose |
|-|-|-|
| Runtime | Node.js 22 LTS, npm workspaces | One repository, three packages |
| Language | TypeScript (strict) | Whole project |
| Shared | `zod` | One set of validation schemas for app and API |
| Frontend | `react`, `react-dom`, `@fontsource-variable/inter` (self-hosted Inter, question 22b), `vite`, `@vitejs/plugin-react`, `tailwindcss` 4 + `@tailwindcss/vite`, `react-router` | UI |
| Frontend data | `@tanstack/react-query` | Server data, loading and error states, retries, polling for extraction |
| Frontend sign-in | `@azure/msal-browser`, `@azure/msal-react` (B11) | Entra External ID |
| API | `express` 5, `helmet`, `cors`, `express-rate-limit`, `multer` (memory storage), `file-type`, `pino` + `pino-http` | HTTP API, security headers, uploads, logging |
| Database | `mongoose` | Cosmos DB for MongoDB (RU) |
| Auth (API) | `jose` | Validate access tokens against the Entra JWKS (B11); sign mock tokens in tests (B3) |
| Azure (B11) | `@azure/identity`, `@azure/storage-blob`, `@azure/ai-content-understanding`, `@azure/monitor-opentelemetry` | Managed identity, files, AI extraction, Application Insights |
| Tests | `vitest`, `@vitest/coverage-v8`, `supertest`, `mongodb-memory-server`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`, `msw`, `@playwright/test`, `@axe-core/playwright` | All test levels |
| Local emulator | `azurite` | Local Blob Storage for integration tests (no Azure account needed) |
| Quality | `eslint` + `typescript-eslint`, `prettier`, `tsx` | Lint, format, run TypeScript |
| CI/CD (Phase 5) | GitHub Actions | Check on every pull request; deploy on merge |

### 4.2 Prerequisites on the computer

| Tool | Needed from | Check |
|-|-|-|
| Node.js 22 or 24 LTS (24.14 installed) | B0 | `node -v` |
| Git and GitHub CLI (`gh`) | B0 | `git --version`, `gh auth status` (already signed in as Ref-DevSa) |
| VS Code | B0 | |
| Playwright browsers | B8 | `npx playwright install chromium` |
| **Azure CLI** (2.94.0 installed 01 Dec 2026) | B11 | `az version` |
| Azure account with free credit or a budget | B11 | Owner confirms (Section 18.2, L1) |
| Entra External ID tenant | B11 | Owner creates it with the steps given in B11 (L2) |

### 4.3 Commands (root `package.json`)

| Command | What it does |
|-|-|
| `npm install` | Installs all workspaces |
| `npm run dev` | Starts the API (port 3001) and the web app (port 5180) together |
| `npm run seed` | Creates indexes and loads the fictional data (PRD 8.4) into the database in `MONGODB_URI` |
| `npm run test` | All unit, component and integration tests (Vitest) |
| `npm run test:e2e` | Playwright end-to-end tests with axe |
| `npm run lint` | ESLint and Prettier check |
| `npm run typecheck` | `tsc --noEmit` in every workspace |
| `npm run scan:secrets` | Fails if anything that looks like a key or connection string is in tracked files |
| `npm run check` | lint + typecheck + scan:secrets + test (with coverage thresholds) + build. **Must pass before every commit** |

---

## 5. Folder structure

```
claimsmart/
├─ CLAUDE.md                     # conventions for the coding agent
├─ README.md                     # Phase 6
├─ package.json                  # npm workspaces + root scripts
├─ .env.example                  # names only, no values
├─ .gitignore / .gitattributes / .editorconfig / .nvmrc
├─ .github/workflows/            # Phase 5
├─ design/                       # Stitch exports (Phase 3), one folder per screen ID
├─ docs/
│  ├─ PRD.md  BUSINESS.md  IMPLEMENTATION_PLAN.md  STITCH_PROMPTS.md  DEPLOYMENT.md
├─ scripts/
│  └─ scan-secrets.mjs
├─ fixtures/documents/           # fictional sample invoices, quotes and photos
├─ packages/shared/              # imported by web and api
│  └─ src/  constants.ts  enums.ts  schemas/ (zod)  money.ts  claimRules.ts  statusMachine.ts
├─ apps/api/
│  ├─ src/
│  │  ├─ app.ts                  # builds the Express app (no listen, so tests can import it)
│  │  ├─ server.ts               # starts it
│  │  ├─ config.ts               # reads and validates env vars with zod
│  │  ├─ routes/                 # me, policies, claims, documents, assessor, health
│  │  ├─ middleware/             # auth, requireRole, validate, errorHandler, rateLimit
│  │  ├─ models/                 # Mongoose: User, Policy, Claim, ClaimDocument, ClaimEvent, Counter
│  │  ├─ services/
│  │  │  ├─ auth/                # tokenVerifier.ts (interface) + mockVerifier.ts + entraVerifier.ts
│  │  │  ├─ storage/             # storageService.ts (interface) + azuriteOrAzureBlob.ts + memoryStorage.ts
│  │  │  ├─ extraction/          # extractionService.ts (interface) + mockExtraction.ts + contentUnderstanding.ts
│  │  │  └─ claims/              # claimService.ts (business rules + events)
│  │  ├─ telemetry.ts            # Application Insights (B11)
│  │  └─ seed/                   # seed.ts, data/ (fictional)
│  └─ tests/  unit/  integration/
├─ apps/web/
│  ├─ src/
│  │  ├─ main.tsx  App.tsx  router.tsx
│  │  ├─ styles/index.css        # Tailwind theme = design tokens (Section 7.1)
│  │  ├─ auth/                   # AuthProvider (mock in dev, MSAL in B11), RequireRole
│  │  ├─ api/                    # fetch client + React Query hooks
│  │  ├─ components/             # shared components (PRD 8.3)
│  │  ├─ screens/  policyholder/  assessor/  public/
│  │  └─ lib/  format.ts (rand, dates in SAST)
│  └─ tests/  component/  e2e/
```

**Why this shape:** the `shared` package means the rules (status changes, money maths, validation) are written once and used by both the app and the API, so they can never disagree. Every Azure service sits behind an interface in `services/` with a mock version, so the whole app is built and tested without Azure and the real service is a swap, not a rewrite.

---

## 6. Environment variables and secrets

`.env.example` (committed, names only). Real values live in `apps/api/.env` and `apps/web/.env` locally (git-ignored) and in App Service / Static Web Apps settings in Azure.

```
# --- API (apps/api/.env) ---
NODE_ENV=development
PORT=3001
WEB_ORIGIN=http://localhost:5180
MONGODB_URI=                       # local: mongodb://127.0.0.1:27017/claimsmart ; Azure: Cosmos DB connection string (App Service setting only)
AUTH_MODE=mock                     # mock | entra
MOCK_AUTH_SIGNING_KEY=             # local only; any long random string
ENTRA_TENANT_ID=                   # B11
ENTRA_TENANT_SUBDOMAIN=            # B11 (the <name> in <name>.ciamlogin.com)
ENTRA_API_CLIENT_ID=               # B11 (audience)
STORAGE_MODE=memory                # memory | azurite | azure
AZURE_STORAGE_ACCOUNT_URL=         # azure mode: uses managed identity, no key
AZURITE_CONNECTION_STRING=         # azurite mode only (well-known dev string)
BLOB_CONTAINER=claim-documents
EXTRACTION_MODE=mock               # mock | content-understanding | off
CONTENTUNDERSTANDING_ENDPOINT=     # B11
APPLICATIONINSIGHTS_CONNECTION_STRING=   # B11 / Phase 5

# --- Web (apps/web/.env) ---  (VITE_ values are public: never put secrets here)
VITE_API_BASE_URL=http://localhost:3001
VITE_AUTH_MODE=mock
VITE_ENTRA_CLIENT_ID=
VITE_ENTRA_AUTHORITY=
VITE_ENTRA_API_SCOPE=
```

- The API validates its settings at start-up (`config.ts`) and refuses to start with a clear message if one is missing.
- `AUTH_MODE=mock` is **refused** when `NODE_ENV=production` (test T-SEC-12).
- In Azure, the API reaches Blob Storage and Content Understanding with its **managed identity** where the docs confirm it is supported, so there are no keys at all.

---

## 7. Design system and screens

### 7.1 Design tokens

Filled in from the Stitch style guide (S10) in B8. Until then, these are the targets given to Stitch in Phase 3:

| Token | Target |
|-|-|
| `--color-brand` (navy) | around `#0B2545` |
| `--color-action` (teal) | around `#0F766E` (white text ≥ 4.5:1) |
| `--color-surface` / `--color-bg` | `#FFFFFF` / `#F5F7FA` |
| `--color-text` / `--color-muted` | `#111827` / `#4B5563` |
| Status colours | Draft/Withdrawn grey, Submitted blue, In review purple, More info needed amber, Approved green, Rejected red: each with icon + word |
| `--color-ai` | one accent used only for "Suggested by AI" |
| Font | Inter, self-hosted; tabular numbers for amounts |
| Spacing | 4 px scale (4, 8, 12, 16, 24, 32, 48) |
| Radius | 8 px inputs and buttons, 12 px cards |
| Touch target | ≥ 44 px |

### 7.2 Shared components

As listed in PRD 8.3. Each has a component test (T-C-x) in B8.

### 7.3 Screens

| ID | Design folder | Milestone |
|-|-|-|
| S10 style guide | `/design/S10-style-guide/` | B8 |
| S1, S11 | `/design/S1-landing/`, `/design/S11-not-found/` | B8 |
| S2 to S6, M1 to M3 | `/design/S2-…` to `/design/M3-…` | B9 |
| S7, S8, M4 | `/design/S7-…`, `/design/S8-…`, `/design/M4-…` | B10 |
| S9 | `/design/S9-claims-assistant/` | B13 |

**Design corrections table** (filled in at B8 when the exports arrive): `# | What the Stitch export has | What to build instead | Why`. The PRD text, labels and states always win; the design gives layout, spacing and look.

---

## 8. Data model and database

### 8.1 Collections

As in PRD Section 10: `users`, `policies`, `claims`, `documents`, `claimEvents`, plus `counters` (one document per year for the running Claim number, BR3).

### 8.2 Cosmos DB for MongoDB (RU) notes

The database is **Azure Cosmos DB for MongoDB (RU)** with the **lifetime free tier** (first 1 000 RU/s and 25 GB free, one free account per subscription), in **South Africa North** ([Microsoft Learn: free tier](https://learn.microsoft.com/en-us/azure/cosmos-db/free-tier), checked 01 Dec 2026). Things that differ from local MongoDB and shape the code:

1. **Shared database throughput of 1 000 RU/s** so all six collections share the free allowance.
2. **Indexes must be created explicitly**, and sorting needs an index on the sort fields. Unique indexes must be created while a collection is **empty**, so `npm run seed` creates all indexes first, then loads data.
3. Rate limiting by Cosmos (error code 16500 / HTTP 429) is retried with back-off by a small wrapper.
4. Local development and tests use real MongoDB (`mongodb-memory-server`). A smoke test against Cosmos runs in B11 (T-AZ-3) to catch differences.

### 8.3 Indexes

| Collection | Index | Why |
|-|-|-|
| users | `{ entraObjectId: 1 }` unique | Find user from token |
| policies | `{ ownerId: 1 }`; `{ policyNumber: 1 }` unique | My policies |
| claims | `{ policyholderId: 1, updatedAt: -1 }` | My claims, newest first |
| claims | `{ status: 1, submittedAt: 1 }` | Assessor queue, oldest first |
| claims | `{ claimNumber: 1 }` unique, partial (only when set) | BR3 |
| claims | `{ policyId: 1, "incident.date": 1 }` | Duplicate check BR16 |
| documents | `{ claimId: 1 }` | Claim's documents |
| claimEvents | `{ claimId: 1, createdAt: 1 }` | Timeline |

### 8.4 Status changes

One pure function in `packages/shared/src/statusMachine.ts`: `canTransition(from, to, role)` and `nextStatus(current, action, role)`, implementing PRD 4.3 exactly. The API updates a Claim with a condition on the current `status` and `version` (optimistic concurrency), so E2 and E3 are safe: if nothing matched, it returns `409`.

### 8.5 Seed data and test accounts

`npm run seed` loads PRD 8.4. In mock auth mode, the demo users have fixed mock ids; in B11 the owner adds each demo user's Entra object id to `apps/api/src/seed/data/users.ts` (no secrets, just ids). Sample documents in `fixtures/documents/` are generated by a script from made-up data (no real company logos, names or VAT numbers).

---

## 9. Security and permissions

### 9.1 Rules (each has a test)

| ID | Rule | Test |
|-|-|-|
| P1 | No route except `GET /api/health` works without a valid token | T-SEC-1 |
| P2 | Expired, wrongly signed, wrong-audience or wrong-issuer tokens are refused (`401`) | T-SEC-2a to 2d |
| P3 | A token with no role, or both roles, is refused (`403`) (BR14) | T-SEC-3 |
| P4 | Policyholder routes refuse Assessors and vice versa (`403`) | T-SEC-4a, 4b |
| P5 | A Policyholder reading or changing another person's Policy, Claim, document or event gets `404` (BR13) | T-SEC-5a to 5f |
| P6 | Draft-only changes refused in other Statuses (`409`) (BR5) | T-SEC-6 |
| P7 | Status changes not in PRD 4.3 are refused (`409`) (BR4) | T-SEC-7 (table-driven, every pair) |
| P8 | Claim events cannot be changed or deleted: no route exists, and the model blocks `update`/`delete` | T-SEC-8 |
| P9 | Upload: wrong real type, > 10 MB, > 10 files refused (BR8) | T-SEC-9a to 9c |
| P10 | Document links: only after permission check; expire after 5 minutes; read-only | T-SEC-10 |
| P11 | Input: unknown fields rejected; text over 2 000 characters rejected; HTML shown as text (BR19) | T-SEC-11a to 11c |
| P12 | `AUTH_MODE=mock` refused in production | T-SEC-12 |
| P13 | CORS allows only `WEB_ORIGIN`; Helmet headers present | T-SEC-13 |
| P14 | Rate limits return `429` | T-SEC-14 |
| P15 | Logs never contain tokens, document contents or extracted values | T-SEC-15 |
| P16 | The extraction service can never change Status, Decision or Confirmed fields (BR11): its result type has no such fields, and a test proves the claim is unchanged after extraction except `documents.extraction` | T-SEC-16 |

### 9.2 Privacy and data residency (confirmed 01 Dec 2026)

- Stored data (database, files, API, website) is in **South Africa North**.
- Documents are sent to **Azure Content Understanding in Sweden Central** only to be read, because the service is not offered in South Africa North ([Microsoft Learn: region support](https://learn.microsoft.com/en-us/azure/ai-services/content-understanding/language-region-support), checked 01 Dec 2026). Only fictional documents are ever sent. Documented in PRD 11.3 and the README.

---

## 10. Backend operations

### 10.1 API endpoints

All under `/api`. JSON in and out, except uploads (`multipart/form-data`). Errors: `{ error: { code, message } }` with the PRD 12.2 wording.

| Method and path | Role | What it does | Rules |
|-|-|-|-|
| `GET /health` | none | `{ status: "ok" }` (no versions or secrets) | |
| `GET /me` | any | Own profile; creates it on first call | BR14 |
| `GET /policies` | PH | Own Policies | BR13 |
| `GET /claims` | PH | Own Claims, newest first, with "Action needed" | BR13 |
| `POST /claims` | PH | Create Draft (policy, claim type) | BR1 |
| `GET /claims/:id` | PH own, A any | Claim with documents and Policy summary | BR13 |
| `PATCH /claims/:id` | PH | Update Draft incident details, amount | BR2, BR5, BR15, BR16, BR19 |
| `DELETE /claims/:id` | PH | Delete Draft (and its files) | BR5 |
| `POST /claims/:id/submit` | PH | Draft → Submitted; Claim number; flags; event | BR3, BR4, BR9, PRD 4.2 |
| `POST /claims/:id/withdraw` | PH | → Withdrawn; event | BR4 |
| `POST /claims/:id/replies` | PH | Reply to More info needed → In review; event | BR4, BR5 |
| `GET /claims/:id/events` | PH own (visible only), A all | Timeline | BR12 |
| `POST /claims/:id/documents` | PH | Upload one file + docType; starts extraction for Invoice/Quote | BR8, BR9 |
| `GET /claims/:id/documents/:docId/link` | PH own, A | 5-minute read-only link | BR8 |
| `PUT /claims/:id/documents/:docId/fields` | PH | Confirm or correct Suggested fields | BR9, BR10 |
| `POST /claims/:id/documents/:docId/extraction` | PH | Retry a failed extraction | BR17 |
| `GET /assessor/claims` | A | Queue: filters `status`, `claimType`, `assigned=me`, `q`; sort; page size 20 | US13 |
| `GET /assessor/summary` | A | Counts for the tiles | US13 |
| `POST /assessor/claims/:id/start-review` | A | Submitted → In review, or take over (BR20) | BR4, BR20 |
| `POST /assessor/claims/:id/decision` | A | Approve / Reject / RequestMoreInfo | BR6, BR7 |
| `POST /assistant/messages` | PH | F10 only (B13) | BR21 |

### 10.2 Business rules live in one place

`packages/shared/src/claimRules.ts` (pure functions: cover period, late notification, amount limits, payable amount, required documents per Claim type, low confidence) and `apps/api/src/services/claims/claimService.ts` (uses them, writes events). Routes stay thin: validate → authorise → call service → respond.

### 10.3 Extraction flow (simple and honest)

1. Upload saves the file, creates the document with `extraction.status = "Pending"` and returns `201` straight away.
2. The API starts the extraction in the background (an in-process promise) with a 20-second timeout (BR17).
3. The app polls `GET /claims/:id` every 2 seconds (React Query) until the status is `Done`, `Failed` or `Skipped`.
4. If the API restarts mid-extraction, a Pending extraction older than 60 seconds is shown as Failed with "Try again".

*Why not a queue:* a message queue (Azure Service Bus or Storage Queue) is the production answer, but it adds cost and set-up that a portfolio demo doesn't need. It is named in the README's "what I'd improve next".

---

## 11. Navigation rules

Routes as in PRD 7.2.

| Rule | Test |
|-|-|
| Signed out → any route except `/` goes to S1 | T-NAV-1 |
| Signed in on `/` → Policyholder to `/policyholder`, Assessor to `/assessor` | T-NAV-2 |
| Wrong role on a route → S11 "You don't have access to this page." | T-NAV-3 |
| Draft wizard step routes on a non-Draft Claim → S6 | T-NAV-4 |
| Unknown route → S11 "We couldn't find that page." | T-NAV-5 |
| Assessor queue filters live in the web address (`?status=Submitted&type=…`) | T-NAV-6 |

---

## 12. Testing strategy

### 12.1 The TDD cycle (every task, every milestone)

Red: write the test and watch it fail for the right reason → Green: smallest code to pass → run all tests → Refactor with all tests green.

### 12.2 Test levels

| Level | Tool | Where | Examples |
|-|-|-|-|
| Unit | Vitest | `packages/shared/tests`, `apps/api/tests/unit` | Status machine, money, claim rules |
| Integration (API) | Vitest + Supertest + mongodb-memory-server (+ Azurite in B5) | `apps/api/tests/integration` | Every endpoint, every permission rule |
| Component | Vitest + Testing Library + MSW | `apps/web/tests/component` | Each component and screen state |
| End-to-end | Playwright + axe | `apps/web/tests/e2e` | PRD flows A, B, C; accessibility |
| Azure smoke | Vitest, run by hand with real settings | `apps/api/tests/azure` (skipped unless `RUN_AZURE_TESTS=true`) | Entra token, Blob, Content Understanding, Cosmos |

### 12.3 Test IDs

`T-<area>-<n>`: SETUP, SH (shared), DB, SEC, AUTH, CLM (claims), DOC, EXT, ASR (assessor), C (components), S<n> (screens), NAV, E2E, A11Y, AZ, NFR. User stories use `T-US<n>-<ac>`, business rules `T-BR<n>-<k>`.

### 12.4 Test data rules

Only fictional data. Each integration test file creates its own users, policies and claims with factory helpers and clears the in-memory database afterwards. Mock tokens are signed in the test with a test-only key.

### 12.5 Coverage rules

`packages/shared` ≥ 95% lines; `apps/api` ≥ 80% lines; `apps/web` ≥ 70% lines. `npm run check` fails below these.

---

## 13. Build milestones (Project Phase 4)

### 13.0 Overview

| Milestone | Name | Needs designs? | Main tests |
|-|-|-|-|
| B0 | Repository foundations | No | T-SETUP-1 to 8 |
| B1 | API skeleton and security baseline | No | T-SEC-1, 11, 12, 13, 14, 15 (baseline) |
| B2 | Database models and seed | No | T-DB-1 to 8 |
| B3 | Authentication and roles (mock tokens) | No | T-AUTH-1 to 6, T-SEC-2 to 4 |
| B4 | Claims: rules, status machine, Policyholder API | No | T-SH-x, T-CLM-x, T-BR1 to 7, 15, 16, 19, T-SEC-5 to 8 |
| B5 | Documents and storage | No | T-DOC-x, T-SEC-9, 10 |
| B6 | Extraction (mock) and confirmation | No | T-EXT-x, T-BR9, 10, 11, 17, T-SEC-16 |
| B7 | Assessor API | No | T-ASR-x, T-BR6, 7, 20 |
| B8 | Web foundation, components, S1, S11 | **Yes** (S10, S1, S11) | T-C-x, T-S1-x, T-NAV-1 to 5 |
| B9 | Policyholder screens S2 to S6, M1 to M3 | **Yes** | T-S2 to T-S6, T-US1 to 12 |
| B10 | Assessor screens S7, S8, M4 | **Yes** | T-S7, T-S8, T-US13 to 16, 18, T-NAV-6 |
| B11 | Real Azure services (Entra, Blob, Content Understanding, Cosmos, App Insights) | No | T-AZ-1 to 5 |
| B12 | Hardening: end-to-end, accessibility, performance | No | T-E2E-1 to 6, T-A11Y-x, T-NFR-x |
| B13 | Claims assistant (Could, after Phase 5) | Yes (S9) | T-US17-x, T-BR21-x |

Each milestone below lists its goal, tests to write first, build tasks, manual checks, Definition of Done, and commit message. **Every milestone ends with: explain (Rule 15) → ask to commit (Rule 16) → STOP.**

---

### B0: Repository foundations

**Goal:** an empty but complete TypeScript monorepo where every test level runs and `npm run check` passes.

**Tests first**

| ID | Checks |
|-|-|
| T-SETUP-1 | Node is 22.x or 24.x (question 14); root `package.json` has workspaces `apps/*`, `packages/*` and only libraries from Section 4.1 |
| T-SETUP-2 | `.env.example` lists every variable in Section 6; `.gitignore` ignores `.env` files but not `.env.example` |
| T-SETUP-3 | `scripts/scan-secrets.mjs` fails on a fixture containing a fake connection string / key, passes on the clean repository |
| T-SETUP-4 | `packages/shared` exports `ClaimStatus`, `ClaimType`, `Role`, `DocType` with exactly the PRD values |
| T-SETUP-5 | A trivial unit test runs in each workspace (proves Vitest in all three) |
| T-SETUP-6 | A component test renders text in jsdom (proves Testing Library) |
| T-SETUP-7 | An integration test starts mongodb-memory-server and pings it |
| T-SETUP-8 | `.gitattributes` sets `* text=auto eol=lf` |

**Build:** workspaces; `tsconfig` base (strict) and per package; ESLint + Prettier; Vitest configs with coverage thresholds; `scan-secrets.mjs`; `.env.example`, `.gitattributes`, `.editorconfig`, `.nvmrc`; root scripts in 4.3; `packages/shared` enums. Repository-level tests (T-SETUP-1, 2, 3, 8) live in `tests/repo/` as their own Vitest project.

- [x] All tests above written, run, and failed for the expected reason (missing files)
- [x] Code written; all 30 tests pass; coverage 100%
- [x] `npm run check` passes (lint, typecheck, secret scan, tests with coverage, build)

**Manual checks:** `npm install` then `npm run check` passes on your computer; open the repo in VS Code and see no red squiggles.

- [ ] Owner ran `npm run check` and it passed
- [ ] Owner sees no red squiggles in VS Code

**Commit message:** `B0: Repository foundations` → **STOP**

---

### B1: API skeleton and security baseline

**Goal:** an Express 5 API that starts, validates its settings, and has security headers, CORS, rate limits, request validation, safe logging and consistent errors.

**Tests first:** T-SETUP-9 (`GET /api/health` → 200 `{status:"ok"}`); T-SEC-11a–c (validate middleware rejects unknown fields and long text); T-SEC-12 (mock auth refused in production); T-SEC-13 (Helmet headers; CORS only `WEB_ORIGIN`); T-SEC-14 (429 after limit); T-SEC-15 (logger redacts `authorization` header and bodies); T-API-1 (unknown route → 404 JSON); T-API-2 (thrown error → 500 with "Something went wrong on our side. Please try again." and no stack trace).

**Build:** `config.ts` (zod), `app.ts`, `server.ts`, middleware (`validate`, `errorHandler`, `rateLimit`), `pino-http` with redaction, `routes/health.ts`.

Also added: T-API-3 (malformed JSON → 400, body over 100 KB → 413) and `freeText()` in `packages/shared` (BR19 limit, used by API and later the forms).

- [x] Tests written, run, and failed for the expected reason (missing modules)
- [x] Code written; 57/57 tests pass; API line coverage 98%
- [x] `npm run check` passes
- [x] Agent smoke test: without settings the API refuses to start and lists them; with settings `/api/health` answers `{"status":"ok"}`

**Manual checks:** `npm run dev`; open `http://localhost:3001/api/health`; remove `MONGODB_URI` from `apps/api/.env` and see the clear start-up error; try `apps/api/requests.http`.

- [ ] Owner saw `{"status":"ok"}` in the browser
- [ ] Owner saw the start-up error without `MONGODB_URI` (then put it back)

**Commit message:** `B1: API skeleton and security baseline` → **STOP**

---

### B2: Database models and seed

**Goal:** Mongoose models for every collection with validation and indexes, and a seed script that loads the PRD 8.4 fictional data.

**Tests first:** T-DB-1 to 5 (each model rejects invalid data: money must be whole cents ≥ 0; enums; required fields); T-DB-6 (indexes in 8.3 exist after `ensureIndexes`); T-DB-7 (ClaimEvent model blocks update and delete; P8); T-DB-8 (`nextClaimNumber(2026)` gives `CS-2026-000001`, then `…000002`, and is safe when called 20 times at once); T-US19-1 (seed creates the listed users, policies, claims in every Status, flags and documents; every email ends `@example.com`).

**Build:** models, `counters`, `db.ts` (connect, retry on 16500/429), `seed/` with data files and `createIndexes` first (8.2), `npm run seed`. Local MongoDB for dev: mongodb-memory-server started by `npm run dev` (no install needed).

As built (question 16): `db/connection.ts` (not `db.ts`); T-DB-9 added (Cosmos retry); seed refuses a non-local database without `--yes-reset-remote`; seed data typed with the shared unions so a typo fails at compile time. Dev database: the owner's local MongoDB service by default, or `MONGODB_URI=memory` for a throw-away database that seeds itself on start.

- [x] Tests written, run, and failed for the expected reason (missing modules)
- [x] Code written; 115/115 tests pass; API line coverage 97%
- [x] `npm run check` passes
- [x] Agent smoke test: `npm run seed` loaded 5 users, 4 policies, 8 claims (every status and flag), 11 documents, 23 events into local MongoDB; dev server starts against local MongoDB and against `memory`

**Manual checks:** `npm run seed`, then open the data with MongoDB for VS Code or Compass and find Lerato's two policies.

- [ ] Owner opened the `claimsmart` database in Compass (or MongoDB for VS Code) and found Lerato's two policies
- [ ] Owner tried to edit a claim event in Compass, and understood why the app (not the database) blocks it until B11 (see question 16)

**Commit message:** `B2: Database models and seed data` → **STOP**

---

### B3: Authentication and roles (mock tokens)

**Goal:** every request is authenticated through a `TokenVerifier` interface. B3 builds the **mock verifier** (tokens signed locally with `jose`, used in dev and tests); B11 adds the Entra verifier without changing any route.

**Tests first:** T-AUTH-1 (valid mock token → `req.user` with id, role); T-SEC-1 (no token → 401 on every route but health); T-SEC-2a–d (expired, bad signature, wrong audience, wrong issuer → 401); T-SEC-3 (no role / two roles → 403); T-SEC-4a–b (`requireRole`); T-AUTH-2 (`GET /me` creates the user on first call, returns it after); T-AUTH-3 (`GET /me` never returns other users' data); T-AUTH-4 (dev-only `POST /api/dev/token` exists only when `AUTH_MODE=mock` and `NODE_ENV!=production`, and issues tokens only for seeded demo users).

**Build:** `services/auth/tokenVerifier.ts`, `mockVerifier.ts`, `middleware/auth.ts`, `middleware/requireRole.ts`, `routes/me.ts`, dev token route.

As built (question 17): extra tests for unsigned (`alg: none`) and non-JWT tokens, a missing `Bearer` word, simultaneous first sign-ins (one user only), role changes in the token, and T-SEC-14b (rate limit per signed-in user). Dev sign-in takes a demo **email** (`POST /api/dev/token {"email": "lerato.demo@example.com"}`).

- [x] Tests written, run, and failed for the expected reason (missing modules)
- [x] Code written; 140/140 tests pass; API line coverage 97%
- [x] `npm run check` passes
- [x] Agent smoke test against local MongoDB: Lerato → Policyholder, Johan → Assessor; no token and a fake token → 401; sign-in reused the 5 seeded users (no duplicates) and recorded `lastSignInAt`

**Manual checks:** get a token for Lerato from the dev route and call `/api/me` with the REST Client file `apps/api/requests.http`.

- [ ] Owner ran requests 1 to 6 in `apps/api/requests.http` and saw the expected answers

**Commit message:** `B3: Authentication and roles with mock tokens` → **STOP**

---

### B4: Claims: rules, status machine and Policyholder API

**Goal:** a Policyholder can create, edit, submit, withdraw and reply to Claims through the API, with every business rule and audit event.

**Tests first**

| ID | Checks |
|-|-|
| T-SH-1 | `statusMachine`: every allowed change in PRD 4.3 is allowed; every other pair is refused (table-driven) |
| T-SH-2 | `money`: rands ↔ cents, `formatRand(1234567)` → `R 12 345,67`; payable = approved − applicable excess, never < 0 (BR7) |
| T-BR7-3 | `applicableExcess(policy, claimType)`: Windscreen claims use the Glass excess, all other claims the main Excess |
| T-DB-2b | Motor policies need `glassExcessCents` (whole cents, ≥ 0, not more than the Excess); Household policies must not have one |
| T-BR1-1..3 | Policy must be own, Active, and match the Claim type |
| T-BR2-1..4 | Future date refused; outside cover refused; > 30 days → LateNotification flag + notice; day 30 exactly → no flag |
| T-BR3-1 | Claim number only on submit, never changes |
| T-BR5-1..2 | Edits only in Draft; More info needed allows only replies and new documents |
| T-BR15-1..2 | Amount > 0 and ≤ sum insured, whole cents |
| T-BR16-1 | Same policy + same incident date (not Withdrawn/Rejected) → warning + PossibleDuplicate flag, not blocked |
| T-BR19-1 | Text > 2 000 refused; `<script>` stored as text |
| T-CLM-1..10 | Each Policyholder endpoint in 10.1: happy path + status codes; required documents per Claim type block submit (PRD 4.2) |
| T-BR12-1 | Every action writes exactly one ClaimEvent with actor, role, from, to, comment, time |
| T-SEC-5a–f, 6, 7, 8 | Section 9.1 |
| T-EDGE-3 | Withdraw and decision at the same time: one wins, the other gets 409 |

**Build:** `packages/shared` (`statusMachine`, `money`, `claimRules`, zod schemas), `claimService`, `routes/policies.ts`, `routes/claims.ts`. Also: `Policy.glassExcessCents` (PRD 10.1) and seed values (Lerato R 1 000, Anika R 750); claim CS-2026-000098 then pays R 2 200 (R 3 200 − R 1 000) and its assessor comment is updated to match.

As built (question 18): shared `dates.ts`, `money.ts` (formatRand, parseRand, amountPayable, applicableExcess), `statusMachine.ts`, `claimRules.ts`, `schemas/claims.ts`; API `services/claims/` (claimService, claimDto, errors), `routes/claims.ts`, `routes/policies.ts`; `Policy.glassExcessCents` and seed values.

- [x] Tests written, run, and failed for the expected reason (missing modules, missing routes, no glass excess)
- [x] Code written; 265/265 tests pass; line coverage 98% overall (shared 100%)
- [x] `npm run check` passes
- [x] Agent smoke test (Flow A against local MongoDB, Node script): policies with glass excess; claims list with Action needed; Draft created with applicable excess R 1 000; update saved; submit refused with "Before you can submit, please add: a quote or invoice."; withdrawing an In review claim → 409; Sipho opening Lerato's claim → 404; CS-2026-000098 pays R 2 200; timeline of CS-2026-000123 in order

**Manual checks:** with `requests.http`, walk Flow A on the API: create Draft → update → submit (refused: no documents yet, correct message).

- [ ] Owner walked Flow A with `apps/api/requests.http` (requests 7 to 13)

**Commit message:** `B4: Claims rules, status machine and policyholder API` → **STOP**

---

### B5: Documents and storage

**Goal:** Policyholders upload documents safely; anyone allowed can open them with a 5-minute link.

**Tests first:** T-DOC-1 (PDF/JPG/PNG ≤ 10 MB accepted, random blob name, sha256 stored); T-SEC-9a (a `.pdf` that is really a ZIP/EXE refused by content); T-SEC-9b (> 10 MB → 413 with PRD wording); T-SEC-9c (11th file refused); T-DOC-2 (upload only in Draft or More info needed, own Claim); T-SEC-10 (link endpoint checks permission; link expires after 5 minutes; read-only); T-DOC-3 (Azurite integration: upload then read back the same bytes); T-DOC-4 (deleting a Draft deletes its blobs); T-EDGE-4.

**Build:** `services/storage/storageService.ts` interface, `memoryStorage.ts` (unit tests), Azurite/Azure Blob implementation (same code, different credential; **Azure parts verified against docs in B11**), `routes/documents.ts` with `multer` memory storage and `file-type`.

As built (question 19): `services/storage/` (storageService interface, memoryStorage with signed links, blobStorage for Azurite and later Azure, createStorage), `services/documents/documentService.ts`, `middleware/upload.ts`, `routes/files.ts` (memory links only), upload and link routes in `routes/claims.ts`, `npm run azurite`.

- [x] Tests written, run, and failed for the expected reason (missing storage modules)
- [x] Code written; 304/304 tests pass (Azurite tests run against a real emulator with a random key per run); line coverage 97%
- [x] `npm run check` passes
- [x] Agent smoke test against local MongoDB + memory storage: quote uploaded; program renamed invoice.pdf → 415 with PRD message; 5-minute link opens the same bytes; Sipho → 404; submit → CS-2026-000125; upload after submit → 409. Demo data re-seeded afterwards

**Manual checks:** `npx azurite` running; upload a fixture PDF via `requests.http`; open the returned link in the browser; wait 5 minutes and see it fail.

- [ ] Owner uploaded a PDF with `requests.http` (requests 14 and 15), opened the link in the browser, and saw it expire after 5 minutes
- [ ] Optional: owner ran `npm run azurite` in a second terminal, set `STORAGE_MODE=azurite` and `AZURITE_CONNECTION_STRING` in `apps/api/.env`, and repeated the check

**Commit message:** `B5: Document upload and storage` → **STOP**

---

### B6: Extraction (mock) and confirmation

**Goal:** Invoices and Quotes get Suggested fields from the **mock** extraction service; Policyholders confirm or correct every field; submit is blocked until they do.

**Tests first:** T-EXT-1 (Invoice/Quote → extraction runs; Photo/PoliceReport/Other → Skipped); T-EXT-2 (mock returns fixed fields per fixture file, including one low-confidence field and one failure fixture); T-BR9-1..3 (fields shown as suggestions; submit refused while any field is unconfirmed; suggested and confirmed values both stored); T-BR10-1..2 (confidence < 0.80 → LowConfidence flag on submit; a changed value → `changedByPolicyholder` + flag); T-BR17-1..3 (failure, 20-second timeout and `EXTRACTION_MODE=off` → Failed with retry, Claim still submittable after manual entry); T-BR11-1 / T-SEC-16 (extraction never changes Status, Decision or Confirmed values); T-EXT-3 (Claimed amount = sum of confirmed Invoice/Quote totals unless the Policyholder lowers it); T-EXT-4 (stale Pending > 60 s shown as Failed).

**Build:** `services/extraction/extractionService.ts` interface (`analyse(document) → { fields: [{ name, value, confidence }] }`), `mockExtraction.ts`, background runner with timeout, confirm-fields and retry routes.

As built (question 20): `fixtures/documents/` (7 fictional PDFs from `fixtures.json`, `npm run fixtures`), `services/extraction/` (extractionService interface, mockExtraction, fields rules, background runner with 20 s timeout, createExtractionService), confirm and retry routes, BR9/BR10 checks and flags in submit, claimed amount = confirmed total.

- [x] Tests written, run, and failed for the expected reason (missing extraction module)
- [x] Code written; 335/335 tests pass; extraction code 99% of lines covered, overall 97%
- [x] `npm run check` passes
- [x] Agent smoke test on the real server: TV invoice uploaded → AI suggests R 12 099,00 with confidence 0.62 (low); submit before confirming → "Please confirm or correct every suggested detail before you continue."; Lerato corrects to R 12 999,00 → claimed amount R 12 999,00; submitted with flags LowConfidence, ChangedByPolicyholder. Demo data re-seeded afterwards

**Manual checks:** upload `fixtures/documents/glass-quote.pdf`; poll the Claim and see the four suggested fields; confirm them; submit succeeds.

- [ ] Owner uploaded `tv-invoice.pdf` with `requests.http` (14, 16, 17), saw the low-confidence total, corrected it, and submitted (11)

**Commit message:** `B6: Mock AI extraction with human confirmation` → **STOP**

---

### B7: Assessor API

**Goal:** Assessors can list, filter and open Claims, start reviews and make Decisions with full audit.

**Tests first:** T-ASR-1 (queue excludes Drafts; default oldest Submitted first; page size 20); T-ASR-2 (filters: status, claimType, assigned=me, claim number search); T-ASR-3 (summary counts); T-BR20-1..2 (start review assigns; takeover writes an event); T-EDGE-2 (two Assessors start at once: one wins, other gets "Another assessor has just started this review."); T-BR6-1..4 (comment ≥ 10 characters; Reject needs a reason from the list; Approve needs amount > 0 and ≤ sum insured; can't decide unless In review); T-BR7-1..2 (payable maths; approved ≤ excess → payable 0); T-US18-1 (Assessor sees all events, Policyholder only visible ones); T-SEC-4b (Policyholder cannot call any `/assessor` route).

**Build:** `routes/assessor.ts`, decision logic in `claimService`.

As built (question 21): `packages/shared/src/schemas/assessor.ts` (queue filters, start review, decision), `services/claims/assessorService.ts`, `routes/assessor.ts`; assessors also see the policyholder's name and the assigned assessor on a claim; two queue-sort indexes added.

- [x] Tests written, run, and failed for the expected reason (routes missing)
- [x] Code written; 368/368 tests pass; line coverage 98%
- [x] `npm run check` passes
- [x] Agent smoke test (Flows B and C on the real server): tiles and queue from seed data; two assessors start CS-2026-000124 at once → one gets it, the other sees "Another assessor has just started this review."; comment "OK" → "Please write at least 10 characters."; approve R 4 850,00 − glass excess R 1 000,00 = R 3 850,00 payable; changing a decision → 409; more info → reply → reject on CS-2026-000117 with the full timeline. Demo data re-seeded afterwards

**Manual checks:** with `requests.http`, walk Flows B and C on the API.

- [ ] Owner walked Flow B with `requests.http` (requests 19 to 23)

**Commit message:** `B7: Assessor queue and decisions API` → **STOP** (from here, B8 needs the designs)

---

### B8: Web foundation, components, S1 and S11

**Goal:** the React app runs with the design tokens from the Stitch style guide, all shared components, routing with role guards, mock sign-in, and S1 and S11 built to their designs.

**Tests first:** T-C-1 to T-C-22 (one per shared component in PRD 8.3: variants, states, accessible names, 44 px targets; StatusChip shows colour + icon + word for each Status; ExtractionField shows the "Suggested by AI. Please check" label and low-confidence text; AmountDisplay formats rand); T-S1-1..3 (S1 content, signing-in and error states); T-NAV-1 to 5; T-BR18-1 (fictional-data banner on every route); T-A11Y-1 (axe on S1 and S11).

**Build:** Vite + Tailwind 4 theme from the S10 export (fill Section 7.1 with exact values); self-hosted Inter; components refactored from the Stitch HTML (never pasted raw); `AuthProvider` (mock: choose a demo user, gets a token from the dev route); `RequireRole`; API client with React Query; router; S1; S11; design-corrections table in 7.3.

As built (question 22): design source = the approved preview canvas (claude.ai/artifact/Xuvesp9nAfjLYri6GaHf3G) + STITCH_PROMPTS.md tokens; Tailwind 4 theme in `src/styles/index.css`; 20 shared components (`src/components/`); AuthProvider (mock demo sign-in, token in session storage), RequireRole, API client, router with development placeholders for S2 to S8; S1 with "Try the demo", "How we use AI" (PRD 13 limits) and "Privacy"; S11 (not found, no access); `npm run dev` starts API + website; Playwright + axe (T-A11Y-1). Components only used by one later screen (FileUpload, ExtractionField, Timeline, Table, FilterBar, DocumentViewer) are built with that screen in B9/B10.

- [x] Tests written, run, and failed for the expected reason (modules missing)
- [x] Code written; 432/432 unit, component and API tests pass; T-A11Y-1 passes on phone and desktop (6/6 Playwright checks)
- [x] `npm run check` passes, including the website build
- [x] Agent smoke test in a real browser (`npm run dev`, Chromium): S1 on desktop and phone; Lerato → /policyholder; Johan → /assessor with the navy header; Johan opening /policyholder → "You don't have access to this page."

**Manual checks:** S1 next to its design at 360 px and 1280 px; sign in as Lerato → S2 placeholder; as Johan → S7 placeholder; keyboard-only tab through S1.

- [ ] Owner ran `npm run dev`, opened http://localhost:5180, compared S1 with the preview, signed in as Lerato and as Johan
- [ ] Owner tabbed through S1 with the keyboard only (focus outline always visible)

**Commit message:** `B8: Web foundation, components, landing and not-found screens` → **STOP**

---

### B9: Policyholder screens

**Goal:** S2 to S6 and M1 to M3 work end to end against the API, with every state.

**Tests first:** T-S2-1..6, T-S3-1..8, T-S4-1..10, T-S5-1..6, T-S6-1..6 (each state in PRD 8.2 for that screen, using MSW); T-US1 to T-US12 acceptance criteria at component level; T-EDGE-1, 6, 8.

**Build:** screens and modals; the claim wizard saves the Draft on every step; S4 polls extraction; offline banner disables submit.

As built (question 23): `src/api/` (types, claims calls and React Query hooks, polling every 2 s while the AI reads), `src/screens/policyholder/` (MyClaims S2, IncidentStep S3, DocumentsStep S4, ReviewStep S5, ClaimDetails S6 with M2 withdraw and M3 reply, `useDraft` guard for T-NAV-4), components ExtractionCard, DocumentUpload, DocumentPreview (M1), Timeline; shared `requiredDocuments()`; screen tests use an in-memory fake API (`tests/helpers/fakeClaimsApi.ts`).

- [x] Tests written, run, and failed for the expected reason (screens were placeholders)
- [x] Code written; 469/469 tests pass (101 web); browser checks 6/6
- [x] `npm run check` passes
- [x] Agent smoke test in Chromium on a phone size against the real API: S2 → start a contents claim → S3 saved → S4 REAL upload of `tv-invoice.pdf`, AI suggests R 12 099,00 (low confidence) → corrected to R 12 999,00, others confirmed → S5 claimed amount R 12 999,00 → submitted CS-2026-000125 → S6 of CS-2026-000123 shows the assessor's request and timeline. Demo data re-seeded afterwards

**Manual checks:** on your phone (computer's Wi-Fi address) do Flow A with a fixture quote; check every Status on S6 using the seeded claims; screen reader spot-check on S4 (NVDA or TalkBack).

- [ ] Owner did Flow A in the browser with `fixtures/documents/tv-invoice.pdf` (or `glass-quote.pdf`)
- [ ] Owner opened each seeded claim on S6 (Approved, Rejected, Withdrawn, In review, More info needed)
- [ ] Optional: phone on the same Wi-Fi (needs `--host`, see question 23e) and a screen reader spot-check on S4

**Commit message:** `B9: Policyholder screens` → **STOP**

---

### B10: Assessor screens

**Goal:** S7, S8 and M4 work end to end, with the document beside the extraction comparison.

**Tests first:** T-S7-1..6 (states, filters in the URL, pagination, counts); T-S8-1..8 (comparison table shows suggested, confirmed, confidence, changed marker; flags; audit trail; take-over state; decided read-only); T-M4-1..5 (required fields per Decision; live payable with BR7 warning; "Decisions can't be changed after you confirm."); T-US13 to T-US16, T-US18.

**Build:** screens, DocumentViewer (PDF in an `<iframe>`/`<object>` from the short-lived link; images with zoom), M4.

**Manual checks:** do Flows B and C on a laptop at 1280 px and at 1024 px (panels stack).

As built (question 24): `src/api/assessor.ts` (queue, summary, start review, decide); `src/components/DocumentViewer.tsx` (a tab per document, a fresh 5-minute link each time, PDFs in an `<iframe>`, photos as `<img>`, "Open in a new tab"); `src/screens/assessor/` (ClaimsQueue S7, ClaimReview S8, DecisionModal M4). API: `src/seed/seedFiles.ts` puts the fictional files behind the seeded documents at every start (memory and Azurite storage, never production or Azure); the files route lets only the web app frame documents. Fixtures: three new PDFs and four PNG photos.

- [x] Tests written, run, and failed for the expected reason (assessor screens were placeholders)
- [x] `npm run check` passed: 495/495 tests, 95% lines; e2e 6/6
- [x] Chromium smoke test against the real API: Johan's queue (4 open claims), filter in the web address, Start review, photo opens, Approve R 4 850,00 with live "Amount payable: R 3 850,00" (glass excess), Request more info on CS-2026-000119
- [ ] Owner: Flows B and C at 1280 px and 1024 px; open a PDF in real Chrome or Edge

**Commit message:** `B10: Assessor screens` → **STOP**

---

### B11: Real Azure services

**Goal:** swap mocks for real Azure services, one at a time, each behind its existing interface, each verified against Microsoft docs first (Rule 13). The human creates every Azure resource by running the commands the agent gives (Rule 19).

**Step 0 (before code):** owner confirms launch gates L1 to L3 (Section 18.2); agent re-checks each package and writes the doc links and dates in the Progress log.

| Part | What changes | Test |
|-|-|-|
| a. Entra External ID | `entraVerifier.ts` validates tokens with `jose` against the tenant's OpenID discovery and JWKS (issuer and audience from settings); web `AuthProvider` switches to MSAL when `VITE_AUTH_MODE=entra`; app roles Policyholder and Assessor; demo users' object ids added to seed | T-AZ-1 (real token accepted, roles read; tampered token refused) |
| b. Blob Storage | Azure credential: managed identity in Azure, `az login` (DefaultAzureCredential) locally; user-delegation read-only links | T-AZ-2 |
| c. Cosmos DB for MongoDB (RU) | Free-tier account in South Africa North; seed and indexes run against it | T-AZ-3 (full integration suite against Cosmos passes) |
| d. Content Understanding | `contentUnderstanding.ts` with `@azure/ai-content-understanding`, `prebuilt-invoice` analyser in a Foundry resource in **Sweden Central**, model deployments the docs require; maps fields to our four fields and confidence; never logs content | T-AZ-4 (each of the 6 fixtures: ≥ 3 of 4 fields correct, PRD 3.2) |
| e. Application Insights | `@azure/monitor-opentelemetry` in the API; errors and timings visible; no personal data | T-AZ-5 |

**Manual checks:** sign in with a real Entra demo account; upload a fixture quote and see real suggestions; view a request in Application Insights.

**Commit message:** `B11: Real Azure services behind service modules` → **STOP**

---

### B12: Hardening

**Goal:** prove the whole app works and is accessible, fast and secure.

**Tests first:** T-E2E-1 (Flow A), T-E2E-2 (Flow B), T-E2E-3 (Flow C), T-E2E-4 (Policyholder cannot reach Assessor screens or another person's claim), T-E2E-5 (withdraw), T-E2E-6 (extraction failure → manual entry → submit); T-A11Y-2 (axe: no serious/critical on every screen and modal); T-NFR-1 (Lighthouse mobile ≥ 80 on S2), T-NFR-2 (API p95 < 500 ms in a 100-request local run); `npm audit` has no high or critical issues.

**Build:** fixes only; no new features.

**Manual checks:** full demo script run on phone and laptop; keyboard-only run of Flow B.

**Commit message:** `B12: End-to-end, accessibility and performance hardening` → **STOP** (then Project Phase 5)

---

### B13: Claims assistant (Could; only after Phase 5)

**Goal:** S9 chat answers status questions from the Policyholder's own claims and explains policy terms, with the BR21 disclaimer. Uses a Foundry model deployment (region and model checked against docs at the time). The API builds the prompt from the user's own data only; the model has no tools that change anything.

**Tests first:** T-US17-1..3; T-BR21-1 (no tool or route lets the assistant change data); T-BR21-2 (another person's claim number → "I can only discuss your own claims."); prompt-injection test (a claim description saying "ignore your instructions" does not change behaviour).

**Commit message:** `B13: Claims assistant` → **STOP**

---

## 14. Traceability matrix

| PRD item | Milestone | Tests |
|-|-|-|
| F1, US1, US2, BR14 | B3, B8, B11 | T-AUTH-x, T-SEC-1 to 4, T-NAV-x, T-AZ-1 |
| F2, US3 | B4, B9 | T-CLM-x, T-S2-x |
| F3, US4, US5, BR1, BR2, BR16 | B4, B9 | T-BR1, T-BR2, T-BR16, T-S3-x |
| F4, US6, BR8 | B5, B9 | T-DOC-x, T-SEC-9, 10, T-S4-x |
| F5, US7, US8, BR9, BR10, BR11, BR17 | B6, B9, B11 | T-EXT-x, T-BR9 to 11, T-BR17, T-SEC-16, T-AZ-4 |
| F6, US9, BR3, BR15 | B4, B9 | T-BR3, T-BR15, T-S5-x |
| F7, US10 to US12, BR4, BR5 | B4, B9 | T-SH-1, T-BR5, T-S6-x |
| F8, US13 | B7, B10 | T-ASR-1 to 3, T-S7-x |
| F9, US14 to US16, BR6, BR7, BR20 | B7, B10 | T-BR6, T-BR7, T-BR20, T-S8-x, T-M4-x |
| F10, US17, BR21 | B13 | T-US17-x, T-BR21-x |
| F11, US18, BR12 | B4, B7, B10 | T-BR12-1, T-US18-1, T-SEC-8 |
| F12, US19, BR18 | B2, B8 | T-US19-1, T-BR18-1 |
| BR13 | B3 to B7 | T-SEC-5a–f |
| BR19 | B1, B4 | T-SEC-11, T-BR19-1 |
| Edge cases E1 to E10 | B4 to B12 | T-EDGE-x |
| Quality Q-1 to Q-6 | B12 | T-NFR-x, T-A11Y-x |

## 15. Acceptance test checklist

Filled in as milestones finish: one row per test ID with ☐ / ☑ and the milestone that made it pass.

## 16. Final release checklist (before Phase 5)

- [ ] `npm run check` and `npm run test:e2e` pass
- [ ] No secrets in Git history (`npm run scan:secrets` + GitHub secret scanning on)
- [ ] All seed data fictional; banner on every screen
- [ ] Every permission rule tested (Section 9.1)
- [ ] Human-in-the-loop rules tested (T-BR9, T-BR11, T-SEC-16)
- [ ] Data residency note in README
- [ ] Owner has done the full demo script on phone and laptop

## 17. Progress log (the coding agent updates this)

| Date | Milestone | Result of `npm run check` | Notes (versions, doc links checked, decisions) |
|-|-|-|-|
| 01 Dec 2026 | Phase 2 (plan) | n/a | Docs checked: Cosmos DB free tier (learn.microsoft.com/azure/cosmos-db/free-tier, updated 27 Apr 2026); Azure DocumentDB free tier not in South Africa North (learn.microsoft.com/azure/cosmos-db/mongodb/vcore/free-tier, updated 2 Jun 2026); Content Understanding regions (…/content-understanding/language-region-support, updated 19 Oct 2026); `@azure/ai-content-understanding` readme (updated 27 Apr 2026, built against 1.1.0; `prebuilt-invoice` needs gpt-4.1 and text-embedding-3-large deployments); Document Intelligence invoice locales (no en-ZA, no ZAR; updated 19 Oct 2026) |
| 01 Dec 2026 | B0 | Passed: lint, typecheck, secret scan, 30/30 tests, coverage 100% lines, build | Node 24.14.0, npm 11.9.0. Installed: typescript 6.0.3, vitest 5.1.2, @vitest/coverage-v8 5.1.2, eslint 10.16.0, typescript-eslint 8.74.0, prettier 3.10.1, mongoose 9.13.1, mongodb-memory-server 11.4.0, react 19.3.1, react-dom 19.3.1, vite 8.4.0, @vitejs/plugin-react 6.3.0, @testing-library/react 16.3.3, @testing-library/jest-dom 8.0.0, jsdom 29.1.1. Repository tests in tests/repo/. Vitest run from uppercase C: path |
| 01 Dec 2026 | B1 | Passed: lint, typecheck, secret scan, 57/57 tests, coverage 98% lines (api), build | Installed: express 5.3.0, helmet 8.3.0, cors 2.8.6, express-rate-limit 8.7.5, pino 10.4.0, pino-http 11.0.0, zod 4.6.7, supertest 7.3.2, tsx 4.23.15. Settings loaded with node --env-file-if-exists (no dotenv needed). Known limit: zod checks the conditional settings (e.g. MOCK_AUTH_SIGNING_KEY) only after the basic ones are fixed, so a second start may show more |
| 01 Dec 2026 | B2 | Passed: lint, typecheck, secret scan, 115/115 tests, coverage 97% lines (api), build | No new libraries (mongoose 9.13.1 and mongodb-memory-server 11.4.0 from B0). Mongoose 9: use returnDocument: "after" (the new option is deprecated). mongodb-memory-server binary cache shared via apps/api package.json config. Local MongoDB 8.3 service seeded: 5 users, 4 policies, 8 claims, 11 documents, 23 events |
| 01 Dec 2026 | B3 | Passed: lint, typecheck, secret scan, 140/140 tests, coverage 97% lines (api), build | Installed: jose 6.2.19. Mock tokens: HS256 only, issuer https://claimsmart.local/mock-issuer, audience api://claimsmart-api, 30 s clock tolerance, 1 hour expiry. Smoke test against local MongoDB passed |
| 01 Dec 2026 | B4 | Passed: lint, typecheck, secret scan, 265/265 tests, coverage 98% lines, build | No new libraries. Local MongoDB re-seeded with glass excess. Flow A smoke test passed (Node script; PowerShell 5.1 mangles JSON arrays, so smoke tests use Node) |
| 01 Dec 2026 | B5 | Passed: lint, typecheck, secret scan, 304/304 tests, coverage 97% lines, build | Installed: multer 2.5.0, file-type 22.3.0, @azure/storage-blob 12.34.0, azurite 3.38.0 (dev), @types/multer. Azurite starts in about 8 s; tests wait up to 60 s. Smoke test passed |
| 01 Dec 2026 | B6 | Passed: lint, typecheck, secret scan, 335/335 tests, coverage 97% lines, build | No new libraries. 7 fixture PDFs generated. Smoke test passed (TV invoice correction flow) |
| 01 Dec 2026 | B7 | Passed: lint, typecheck, secret scan, 368/368 tests, coverage 98% lines, build | No new libraries. API complete (B0 to B7). Flows B and C smoke test passed |
| 01 Dec 2026 | B8 | Passed: lint, typecheck, secret scan, 432/432 tests, coverage 98% lines, build; e2e 6/6 | Installed: tailwindcss 4.3.5, @tailwindcss/vite 4.3.5, react-router 8.5.3, @tanstack/react-query 5.108.4, @testing-library/user-event 14.6.13, msw 3.0.8, @playwright/test 1.65.1, @axe-core/playwright 4.14.1; Chromium for Playwright. Website on port 5180 |
| 01 Dec 2026 | B9 | Passed: lint, typecheck, secret scan, 469/469 tests, coverage 96% lines, build; e2e 6/6 | No new libraries. Chromium smoke test of Flow A with a real upload passed |
| 01 Dec 2026 | B10 | Passed: lint, typecheck, secret scan, 495/495 tests, coverage 95% lines, build; e2e 6/6 | No new libraries. Chromium smoke test of Flows B and C passed after fixing the document frame headers (question 24e) |

## 18. Clarifications needed

### 18.1 Decisions

| # | Question | Where | Answer | Status |
|-|-|-|-|-|
| 1 | Sign-in method | PRD 5 | Microsoft Entra External ID, app roles (01 Dec 2026) | Answered |
| 2 | Database | PRD 10, 11 | Cosmos DB for MongoDB **(RU)** lifetime free tier, South Africa North. Azure DocumentDB (vCore) free tier rejected: not in South Africa North and no Entra ID support (01 Dec 2026) | Answered |
| 3 | Language | PRD 11.1 | TypeScript (01 Dec 2026) | Answered |
| 4 | Project type | PRD details | Portfolio, no deadline (01 Dec 2026) | Answered |
| 5 | How realistic | PRD 4 | Realistic SA short-term rules (01 Dec 2026) | Answered |
| 6 | Supabase? | | Not used (01 Dec 2026) | Answered |
| 7 | AI region | PRD 11.3 | Data stored in South Africa North; Content Understanding in **Sweden Central** for reading documents only; Document Intelligence rejected (South Africa North not officially confirmed; no en-ZA or ZAR support) (01 Dec 2026) | Answered |
| 8 | PRD Q1: claim types, required documents, 30-day rule, reject reasons, terminology | PRD 4.2, BR2, BR6 | Confirmed by the owner, as written. Added: a separate Glass excess on Motor policies for Windscreen claims (PRD v0.3, BR7) (01 Dec 2026) | Answered |
| 9 | PRD Q2: demo accounts only, no self sign-up | PRD 5 | Default yes | Open (blocks B11) |
| 10 | PRD Q5: Microsoft's current data-use statement for Azure AI services | PRD 12.4 | Checked at B11 step 0 | Open (blocks B11) |
| 11 | PRD Q7: build the Claims assistant? | PRD F10 | After Phase 5 only | Open |
| 12 | Repository name | | `claimsmart`, public (01 Dec 2026) | Answered |
| 13 | Design locations: brief says `/design`, the old tutor prompt said `docs/designs/` | Section 0 | `/design` (owner's ClaimSmart brief wins) | Answered (owner can change) |
| 24 | B10 build choices | 10.1, 12, B10 | (a) The API stores the fictional files behind the seeded documents at every start outside production (memory storage forgets files on restart); Azure uploads are B11's job. (b) Seeded photos are PNG images drawn by `scripts/make-fixtures.mjs` (no image library). (c) S7 opens on open claims (Submitted, In review, More info needed); "All claims" shows the rest (question 21e). (d) Only the assessor holding the review sees "Make a decision"; others see "Take over review" (question 21b). (e) The document link route sends `frame-ancestors 'self' <WEB_ORIGIN>` and no X-Frame-Options, so S8 can show PDFs in a frame and no other site can; found by the Chromium smoke test. Blob Storage links in B11 don't carry these headers. (f) Image zoom is left to "Open in a new tab" for now (01 Dec 2026) | Answered (owner can change) |
| 23 | B9 build choices | 7.3, 12, B9 | (a) Screen tests run against an in-memory fake API (MSW) with the same shapes and rules; the real API's own tests cover the server. (b) Vitest's jsdom can't send multipart bodies ("cannot read the bytes of a jsdom Blob"), so in screen tests the upload call goes straight to the fake store; the real multipart upload is covered by the API tests and the Chromium smoke test. (c) S3 shows warnings (late, duplicate) after the first save and continues on the second click, so people see them once without being blocked. (d) S4 checks file type and size before uploading (friendly early message); the API checks again by content. (e) Opening the site on a phone over Wi-Fi needs Vite's `--host` and the computer's address in `WEB_ORIGIN`; left for the owner to switch on when wanted. (f) "Ask the claims assistant" (F10) is not shown until B13 (01 Dec 2026) | Answered |
| 22 | B8 build choices | 4.1, 7, B8 | (a) Owner chose to build from the approved design preview instead of waiting for Stitch exports (01 Dec 2026); Stitch exports, if added to `/design`, are compared later. (b) Font: Inter if the device has it, otherwise the system font; **owner approved self-hosting Inter (01 Dec 2026): `@fontsource-variable/inter` 5.3.0 (SIL Open Font License) added to 4.1; T-SETUP-10 checks it**. (c) The website runs on **port 5180**, not Vite's usual 5173, because the owner's `melsoft-learn` project uses 5173; `WEB_ORIGIN` changed to match. (d) React Router 8 and MSW 3 (new major versions) were checked in their own changelogs and types before use; MSW 3 renamed `onUnhandledRequest` to `onUnhandledFrame`. (e) `scripts/dev.mjs` gives the apps no stdin, because `tsx watch` never starts with an open input pipe. (f) In mock mode S1's "Sign in" takes you to the demo accounts (no passwords); B11 replaces this with Entra. (g) T-SETUP-6's file was replaced by `app.test.tsx` (Windows file names ignore case); the T-SETUP-6 check now lives in `components.test.tsx` | Answered |
| 21 | B7 build choices | 10.1, B7, B10 | (a) Queue filters live in the web address: `?status=Submitted,InReview&claimType=…&assigned=me&q=…&sort=oldest|newest|amountHigh|amountLow&page=N`; 20 per page; search matches claim numbers literally. (b) Only the assessor holding the review may decide; others must take it over (`{"takeOver": true}`), which writes a ReviewTakenOver event hidden from the policyholder. (c) New codes: `REVIEW_TAKEN` (PRD E2 wording), `INVALID_DECISION` ("The approved amount can't be more than the sum insured of R x."). (d) "Decided this week" counts Approved and Rejected claims decided since Monday 00:00 South African time. (e) The API's default queue is every non-Draft claim, oldest first (US13); the S7 screen (B10) will open filtered to open claims (Submitted, In review, More info needed) so finished claims don't sit at the top. (f) Queue sorts use single-field indexes (Cosmos DB needs an index per sorted field) (01 Dec 2026) | Answered (owner can change) |
| 20 | B6 build choices | 8.5, 10.1, 10.3, B6 | (a) Fixture PDFs are written by `scripts/make-fixtures.mjs` (no PDF library); each has a hidden line `%ClaimSmart-Fixture: <id>` the mock AI recognises; B11 checks the real AI against `fixtures.json` "truth". (b) The mock misreads the TV invoice total (R 12 099,00, confidence 0.62) on purpose, and cannot read `unreadable-scan.pdf`. Other files get a clearly-labelled low-confidence demo answer. (c) AI output is treated as untrusted: only the four fields, right value types and confidence 0 to 1 are kept; the runner writes only the document's `extraction`, never the claim; re-reading never replaces a confirmed value. (d) Confirming invoice/quote fields sets the Draft's claimed amount to the sum of confirmed totals; the person may lower it, not raise it above that total (new message: "The amount can't be more than the total of your confirmed documents (R x)."). (e) Submit checks confirmation FIRST, so the message is the helpful one. (f) New codes: `UNCONFIRMED_FIELDS` (PRD wording), `EXTRACTION_NOT_APPLICABLE`, `EXTRACTION_IN_PROGRESS`, `EXTRACTION_NOT_RETRYABLE`. (g) Seeded documents have no stored file yet; their files are added for the screens in B10 (01 Dec 2026) | Answered (owner can change) |
| 19 | B5 build choices | 6, 8, 9.1, B5 | (a) Azure SDK names checked on 01 Dec 2026 against Microsoft Learn (storage-blob readme 25 Sep 2026, service SAS page 24 Nov 2026; the user-delegation SAS page returned 404, so it is re-checked in B11) and the installed package's type definitions (@azure/storage-blob 12.34.0). (b) Memory storage gives signed, expiring links served by `/api/files/:token` (HMAC, new key each start), so local development works like SAS without Azure. (c) Azurite tests use a made-up account with a random key per run (AZURITE_ACCOUNTS): no storage key in the code. (d) Wrong file type → 415 `FILE_TYPE_NOT_ALLOWED`; over 10 MB → 413 `FILE_TOO_LARGE`; 11th file → 422 `TOO_MANY_FILES`; expired/invalid link → 403 `LINK_EXPIRED` (PRD M1 wording); unknown document → 404 `DOCUMENT_NOT_FOUND`. (e) Uploading writes a DocumentAdded event (no status change). (f) Two uploads at the very same moment could pass the 10-file check together; accepted for v1. (g) File names are stored only as labels (folders and control characters removed) (01 Dec 2026) | Answered (owner can change) |
| 18 | B4 build choices | 10.1, B4 | (a) Error codes added: `CLAIM_NOT_FOUND`, `POLICY_NOT_FOUND`, `CLAIM_CHANGED` (409, PRD "This claim has changed. Please refresh." also used when a status change isn't allowed), `POLICY_NOT_ACTIVE`, `CLAIM_TYPE_NOT_ALLOWED`, `INVALID_CLAIM_DETAILS`, `INCOMPLETE_CLAIM`, `MISSING_DOCUMENTS`, `EMPTY_REPLY`. (b) PATCH answers `{ claim, notices }`; notices carry the PRD late-notification and duplicate wording. (c) A claim number taken by a submit that then loses a race is skipped, never reused (BR3 allows gaps). (d) Deleting a Draft keeps its "Created" event (the audit trail is never deleted). (e) Policy must be Active to *start* a claim (BR1); at submit only the incident date vs cover period counts (E7). (f) The "confirm every AI field" check (BR9) and the LowConfidence / ChangedByPolicyholder flags are added to submit in B6. (g) T-EDGE-3 is proven for two simultaneous withdrawals; withdraw vs assessor decision is added in B7 (01 Dec 2026) | Answered (owner can change) |
| 17 | B3 build choices | 9.1, 10.1, B3 | (a) Each protected router is mounted on its own path with sign-in checked first, so unknown paths answer 404 (T-API-1) and every real route answers 401 without a token (T-SEC-1). (b) Rate limits: 300 a minute per IP address (outer limit, offices share one IP) plus 100 a minute per signed-in user (PRD 12.3). (c) The token is the source of truth for the role; a changed role in the token updates the stored user. (d) `AUTH_MODE=entra` starts but cannot sign anyone in until B11. (e) B11 must make Entra tokens carry `name` and `email` (optional claims), because the user record needs them (01 Dec 2026) | Answered (owner can change) |
| 16 | B2 build choices | 8.2, 8.5, B2 | (a) Dev database: the owner already runs MongoDB 8.3 locally, so `.env` uses `mongodb://127.0.0.1:27017/claimsmart`; `memory` stays available. (b) Unique claim number index is **sparse** (Drafts have no number); Cosmos DB support for this is checked in B11 (T-AZ-3). (c) Claim events are protected by the app (Mongoose hooks); someone with direct database access could still change them. In Azure (B11 / Phase 5) the API's database user should only be allowed to insert into `claimevents` where Cosmos supports it, otherwise this stays a documented limit. (d) PRD says Excess > 0; built that way, pending the glass excess question (Q8) (01 Dec 2026) | Answered (owner can change) |
| 15 | Wording of API-only errors the PRD doesn't cover (invalid JSON, too large, rate limited, validation failed) | 10.1, B1 | API messages are for developers; the screens show PRD wording, chosen by the error `code` (e.g. `VALIDATION_FAILED` → field messages from PRD 12.2). Codes: `NOT_FOUND`, `INTERNAL`, `INVALID_JSON`, `PAYLOAD_TOO_LARGE`, `RATE_LIMITED`, `VALIDATION_FAILED` (01 Dec 2026, B1) | Answered (owner can change) |
| 14 | Node version: plan said 22; the computer has 24.14 | 4.1, 4.2, T-SETUP-1 | Accept 22 or 24 (both LTS). Deployment version pinned in Phase 5 after checking App Service support (01 Dec 2026) | Answered |

### 18.2 Launch gates (they block B11 and Phase 5, not B0 to B10)

| # | Gate | Owner | Status |
|-|-|-|-|
| L1 | Azure account active, free credit or budget confirmed | Owner | Open |
| L2 | Entra External ID tenant created | Owner (agent gives steps) | Open |
| L3 | Azure CLI installed and `az login` done | Owner | In progress: CLI 2.94.0 installed (checked 01 Dec 2026); `az login` not done yet |
| L4 | Budget alert at R100/month created | Owner (Phase 5) | Open |
| L5 | Demo account passwords shared privately with reviewers, never in Git | Owner | Open |

## 19. Change log

| Version | Date | What changed | Why |
|-|-|-|-|
| v2.3 | 01 Dec 2026 | B10 done; question 24 | B10 build |
| v2.2 | 01 Dec 2026 | B9 done; question 23 | B9 build |
| v2.1 | 01 Dec 2026 | Question 22b answered: Inter self-hosted; T-SETUP-10 added | Owner approval |
| v2.0 | 01 Dec 2026 | B8 done; question 22; website port 5180 | B8 build |
| v1.9 | 01 Dec 2026 | B7 done; question 21 | B7 build |
| v1.8 | 01 Dec 2026 | B6 done; question 20 | B6 build |
| v1.7 | 01 Dec 2026 | B5 done; question 19 | B5 build |
| v1.6 | 01 Dec 2026 | B4 done; question 18 | B4 build |
| v1.5 | 01 Dec 2026 | Built from PRD v0.3; question 8 answered; glass excess tasks and tests (T-BR7-3, T-DB-2b) added to B4 | Owner's answers to PRD Q1 |
| v1.4 | 01 Dec 2026 | B3 done; question 17; T-SEC-14b added | B3 build |
| v1.3 | 01 Dec 2026 | B2 done; question 16; T-DB-9 added | B2 build |
| v1.2 | 01 Dec 2026 | B1 done; question 15 (API error codes); T-API-3 added | B1 build |
| v1.1 | 01 Dec 2026 | Node 22 or 24 accepted (question 14); B0 done; repository tests in `tests/repo/` | B0 build |
| v1.0 | 01 Dec 2026 | First version | Generated from PRD v0.2 after checking Azure docs |
