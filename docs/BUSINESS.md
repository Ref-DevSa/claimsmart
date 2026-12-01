# ClaimSmart: users, impact and business model

Refilwe Segoe · v0.1 · 01 Dec 2026 · Goes with `docs/PRD.md` v0.1

> ClaimSmart is a portfolio project with fictional data. This document explains how it **would** create value as a real product. Figures marked *illustrative* are assumptions for discussion, not research results. Replace them with real numbers from an insurer before using them in a pitch.

## 1. The problem

Claims are the moment of truth in insurance: the customer has paid premiums for years, and this is when they find out whether the insurer is there for them. Today, lodging a motor or household claim often means a phone call, emailed attachments and details typed twice: once by the customer and once by claims staff. Slow, unclear claims lead to complaints, cancelled policies and bad reviews, while claims staff spend much of their day on admin instead of judgement.

## 2. The product

ClaimSmart is a claims "front door" with two sides:

- **Policyholders** submit a claim from their phone, upload documents, and let AI pre-fill invoice and quote details, which they confirm before submitting. They track the claim's status online.
- **Assessors** work from one queue and see the document next to the extracted data, with differences and risks flagged. They decide, with a comment and a full audit trail.

The AI only reads documents. **People confirm the data and people make every decision.**

## 3. Who benefits, and how

| Who | Benefit | How ClaimSmart delivers it |
|-|-|-|
| **Policyholders** | Faster, less stressful claims | Claim from a phone in minutes, no retyping, status visible any time, clear reasons for decisions |
| **Assessors** | More time for judgement, less admin | Pre-filled, confirmed data; document side by side; flags (late, duplicate, low confidence); one queue |
| **Insurer (owner)** | Lower cost per claim, happier customers, fewer complaints | Less call-centre volume ("where is my claim?"), less rekeying, fewer errors, a complete audit trail for compliance |
| **Compliance and risk teams** | Evidence of fair treatment | Every action and reason is recorded (Treating Customers Fairly outcome 6: no unreasonable barriers to claims) |
| **Brokers and bancassurers** | A modern claims experience without building one | White-label front end in their own brand |

## 4. Our promises (they shape the business model)

1. **AI never decides.** We sell faster admin, not automated rejection. This lowers regulatory risk and builds customer trust.
2. **Customers own their data.** POPIA by design: minimum data, purpose-limited, role-based access, and data kept in South Africa where Azure services allow.
3. **Transparent AI.** Every AI value is labelled and its confidence shown.

## 5. How the product makes money (business-to-business)

ClaimSmart is sold to **insurers, brokers and bancassurers**, never charged to policyholders.

| Revenue stream | How it works | Example price (*illustrative*) |
|-|-|-|
| Platform licence (SaaS) | Monthly fee per insurer, including hosting, support and updates | R40 000 per month for a mid-size insurer |
| Per-claim fee | Small fee per submitted claim, so cost grows with value | R15 per claim |
| Assessor seats | Optional per-user fee above an included number | R600 per assessor per month |
| Set-up and integration | One-off fee to connect to the insurer's policy and claims systems and apply their brand | R150 000 once |

### 5.1 Value for the insurer (*illustrative* example)

A mid-size insurer receiving **3 000 motor and household claims a month**:

| Saving | Assumption | Monthly value |
|-|-|-|
| Fewer "status update" calls | 2 fewer calls per claim × 3 000 claims × R25 per call | R150 000 |
| Less rekeying by assessors | 8 minutes saved per claim × 3 000 claims = 400 hours × R250 per hour | R100 000 |
| Fewer amount and date errors | 2% of claims avoided rework × R500 per rework | R30 000 |
| **Total saving** | | **R280 000** |
| ClaimSmart cost | R40 000 licence + 3 000 × R15 | R85 000 |
| **Net benefit to the insurer** | | **About R195 000 per month (about 3.3 times the cost)** |

Customer retention is on top of this: a smooth claim is a strong reason to renew a policy.

## 6. Costs (running the product)

| Cost | Demo (this portfolio) | Production (*illustrative*, one mid-size insurer) |
|-|-|-|
| Azure hosting (Static Web Apps, App Service, Cosmos DB, Blob) | R0 to R100 per month on free tiers | R8 000 to R20 000 per month (scaled, backed up, monitored) |
| AI extraction (Content Understanding, pay per page) | Cents (a few test documents) | About R0.50 to R2 per claim depending on pages (check current Azure pricing) |
| Sign-in (Entra External ID) | Free up to 50 000 monthly users | Free tier usually covers one insurer's claimants |
| People | Owner's time | Support, development, security testing, compliance |

Because cloud and AI costs grow with claim volume, the **per-claim fee** keeps margins healthy as customers grow.

## 7. Why Azure matters to buyers

Many South African banks and insurers already use Microsoft (Entra for staff sign-in, Microsoft 365, Azure). ClaimSmart uses the same platform, so:

- their security teams already know how to review it;
- it can run in the **South Africa North** region for data residency;
- it uses their existing Microsoft agreements and Azure spend commitments.

## 8. Plan to grow

1. **Portfolio (now):** a working demo that proves the idea and the owner's skills.
2. **Pilot:** one broker or small insurer, windscreen claims only (simple, high volume, low value), for 3 months.
3. **Prove the numbers:** measure claim time, call volume and assessor time before and after.
4. **Expand:** all motor and household claim types, then more insurers; add email/WhatsApp updates and South African languages.
5. **Later:** integrations with policy administration systems; human-reviewed fraud signals; analytics for claims managers.

## 9. Risks and how we handle them

| Risk | How we handle it |
|-|-|
| Regulators or customers distrust AI in claims | Human in the loop by design; AI never decides; full audit trail; Responsible AI section in the PRD |
| AI misreads documents | Confidence scores, low-confidence highlights, confirm-every-field rule, manual fallback |
| Data breach | Least-privilege access, private storage, short-lived links, managed identities, security testing before any pilot |
| Big insurers build their own | Focus on smaller insurers and brokers first; be faster to set up and cheaper than building in-house |
| Cloud costs rise with volume | Per-claim pricing; monitor costs with budgets and alerts |

## 10. Why this team and this product

The owner moved into software from banking and insurance, so ClaimSmart is built by someone who has seen the claims problem from the inside. The owner knows the terms (excess, sum insured, late notification, assessor queue), understands why fairness and audit trails matter to insurers, and builds with the cloud platform their IT departments already trust.
