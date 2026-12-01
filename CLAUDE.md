# CLAUDE.md: ClaimSmart conventions

ClaimSmart is an AI-assisted South African motor and household insurance claims web app. It is a portfolio project on Azure. It uses fictional data only and always keeps a human in the loop.

## Read first, every session

1. This file, then `docs/IMPLEMENTATION_PLAN.md` (Sections 1, 2, 17 and 18 above all), then `docs/PRD.md`.
2. Find the next unfinished milestone in the Progress log (plan Section 17). Tell the owner where we are before doing anything.
3. Follow the 20 rules in plan Section 2 at all times. The most important:
   - One milestone at a time. TDD: failing test, then code, then `npm run check`.
   - **Ask before every `git commit` and `git push`.** Suggest the milestone's commit message and wait.
   - After every milestone, **explain** what changed, why it is built that way (and the other options), and how it helps policyholders, assessors and the insurer's business. Keep it short enough for the owner to repeat in an interview.
   - Never guess. Add open items to plan Section 18 and ask.
   - Never create, change or delete Azure resources yourself. Give the owner the command.

## Working with the owner

- The owner is a junior full-stack developer moving from banking and insurance into software. They are studying for AZ-900 and AI-901. Explain the Azure concept behind each Azure step.
- Use plain English. The owner's insurance knowledge overrides ours on claims terms and rules.
- Play the role of the senior developer: challenge weak choices and recommend one option, with a reason.

## Non-negotiables

- **Human in the loop:** AI only suggests. Policyholders confirm every extracted field (BR9). Only Assessors decide. No code path lets AI change a Status, a Decision or a Confirmed field (BR11, test T-SEC-16).
- **Fictional data only:** use `@example.com` emails, made-up names, suppliers and VAT numbers. Never use real personal data.
- **Secrets:** environment variables only. Never put them in code, tests, logs or Git. Keep `.env.example` current (names only). `npm run scan:secrets` must pass.
- **Permissions are enforced on the API**, never only in the UI. Return `404` for other people's records. Every rule has a test (plan Section 9.1).
- **Azure SDKs:** never write Azure or Foundry code from memory. Check the current Microsoft Learn docs first, record the link and date in the Progress log, and keep the code inside its service module.

## Architecture in one breath

React + Vite + Tailwind 4 (`apps/web`, Azure Static Web Apps) → Express 5 API (`apps/api`, Azure App Service) → Cosmos DB for MongoDB (RU) via Mongoose, Blob Storage (private container, 5-minute links), Content Understanding (`prebuilt-invoice`, **Sweden Central**, reading only), Entra External ID (app roles `Policyholder` and `Assessor`), Application Insights. Shared zod schemas and rules live in `packages/shared`. Stored data is in **South Africa North**.

## Code conventions

- TypeScript strict everywhere. Use npm workspaces: `apps/api`, `apps/web`, `packages/shared`.
- Names come from PRD key terms (plan Section 3.4): `Claim`, `ClaimStatus.MoreInfoNeeded`, `excessCents` and so on.
- **Money is whole cents (integers)**. Format it only at the edge with `formatRand` (`R 12 345,67`). Never use floating-point rands.
- Store dates in UTC and show them in South African time (SAST).
- Status changes only go through `packages/shared/src/statusMachine.ts`. Business rules only go in `claimRules.ts` and `claimService.ts`. Routes stay thin: validate → authorise → service → respond.
- Each Azure service sits behind an interface in `apps/api/src/services/<name>/` with a mock implementation. Switch between them with `AUTH_MODE`, `STORAGE_MODE` and `EXTRACTION_MODE`.
- Use the exact PRD wording for labels and messages. Use design tokens, never hard-coded colours or sizes.
- Accessibility: WCAG 2.2 AA, 44 px targets, status shown as colour + icon + word, and every field has a visible label.
- Keep files small and focused. Don't add libraries outside plan Section 4.1 without asking.

## Commands

`npm run dev` · `npm run seed` · `npm run test` · `npm run test:e2e` · `npm run check` (must pass before any commit)

## Commits

Use the milestone's commit message from the plan, for example `B4: Claims rules, status machine and policyholder API`. End each commit with the Co-Authored-By line the session provides. Work on `main` unless the owner asks for branches or PRs.
