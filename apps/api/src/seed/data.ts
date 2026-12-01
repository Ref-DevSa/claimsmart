// PRD 8.4 sample data. EVERYTHING HERE IS FICTIONAL: the people, policies,
// vehicles, addresses, suppliers and claims are made up for the demo (BR18).
// Claim numbers and amounts match the Stitch design prompts so screens and data agree.

import type {
  ClaimEventAction,
  ClaimFlag,
  ClaimStatus,
  ClaimType,
  DocType,
  ExtractionFieldName,
  RejectReason,
} from "@claimsmart/shared";

export const SEED_YEAR = 2026;
/** Highest claim number used below; new claims continue from the next one. */
export const LAST_SEEDED_CLAIM_SEQ = 124;

export const users = [
  {
    key: "lerato",
    entraObjectId: "mock-lerato",
    role: "Policyholder",
    fullName: "Lerato Mokoena",
    email: "lerato.demo@example.com",
  },
  {
    key: "sipho",
    entraObjectId: "mock-sipho",
    role: "Policyholder",
    fullName: "Sipho Ndlovu",
    email: "sipho.demo@example.com",
  },
  {
    key: "anika",
    entraObjectId: "mock-anika",
    role: "Policyholder",
    fullName: "Anika Pretorius",
    email: "anika.demo@example.com",
  },
  {
    key: "johan",
    entraObjectId: "mock-johan",
    role: "Assessor",
    fullName: "Johan van Wyk",
    email: "johan.assessor@example.com",
  },
  {
    key: "naledi",
    entraObjectId: "mock-naledi",
    role: "Assessor",
    fullName: "Naledi Khumalo",
    email: "naledi.assessor@example.com",
  },
] as const;

export type UserKey = (typeof users)[number]["key"];

export const policies = [
  {
    key: "leratoMotor",
    owner: "lerato",
    policyNumber: "MOT-100234",
    type: "Motor",
    status: "Active",
    coverStart: "2026-03-01",
    coverEnd: "2027-02-28",
    sumInsuredCents: 22_000_000,
    excessCents: 500_000,
    glassExcessCents: 100_000,
    insuredItem: { make: "Volkswagen", model: "Polo", year: 2019, registration: "CA 123-456" },
  },
  {
    key: "leratoContents",
    owner: "lerato",
    policyNumber: "HHC-200871",
    type: "Household",
    status: "Active",
    coverStart: "2026-06-01",
    coverEnd: "2027-05-31",
    sumInsuredCents: 15_000_000,
    excessCents: 250_000,
    insuredItem: { address: "12 Vilakazi Street, Soweto", cover: "Contents" },
  },
  {
    key: "siphoBuilding",
    owner: "sipho",
    policyNumber: "HHB-300412",
    type: "Household",
    status: "Active",
    coverStart: "2026-04-01",
    coverEnd: "2027-03-31",
    sumInsuredCents: 180_000_000,
    excessCents: 750_000,
    insuredItem: { address: "8 Marine Drive, Durban North", cover: "Building" },
  },
  {
    // Lapsed on purpose: shows BR1 (claims need an Active policy).
    key: "anikaMotor",
    owner: "anika",
    policyNumber: "MOT-100990",
    type: "Motor",
    status: "Lapsed",
    coverStart: "2025-07-01",
    coverEnd: "2026-06-30",
    sumInsuredCents: 38_000_000,
    excessCents: 400_000,
    glassExcessCents: 75_000,
    insuredItem: { make: "Toyota", model: "Corolla Cross", year: 2021, registration: "GP 456-789" },
  },
] as const;

export type PolicyKey = (typeof policies)[number]["key"];

/** One step in a claim's history; the seed script turns each into a Claim event. */
export interface SeedStep {
  at: string;
  by: UserKey;
  action: ClaimEventAction;
  to: ClaimStatus;
  comment?: string;
  visibleToPolicyholder?: boolean;
}

export interface SeedField {
  name: ExtractionFieldName;
  suggested: string | number;
  confidence: number;
  confirmed?: string | number;
}

export interface SeedDocument {
  docType: DocType;
  file: string;
  mimeType: "application/pdf" | "image/jpeg" | "image/png";
  sizeBytes: number;
  fields?: SeedField[];
}

export interface SeedClaim {
  seq?: number;
  policy: PolicyKey;
  claimType: ClaimType;
  status: ClaimStatus;
  incident: {
    date: string;
    time?: string;
    place: string;
    description: string;
    sapsCaseNumber?: string;
  };
  claimedAmountCents: number;
  flags?: ClaimFlag[];
  assignedTo?: UserKey;
  decision?: {
    outcome: "Approve" | "Reject" | "RequestMoreInfo";
    reason?: RejectReason;
    comment: string;
    approvedAmountCents?: number;
    by: UserKey;
    at: string;
  };
  documents: SeedDocument[];
  steps: SeedStep[];
}

// A quote/invoice the policyholder accepted exactly as the AI suggested it.
const accepted = (
  supplier: string,
  date: string,
  cents: number,
  description: string,
): SeedField[] => [
  { name: "supplier", suggested: supplier, confidence: 0.97, confirmed: supplier },
  { name: "documentDate", suggested: date, confidence: 0.95, confirmed: date },
  { name: "totalAmount", suggested: cents, confidence: 0.92, confirmed: cents },
  { name: "description", suggested: description, confidence: 0.88, confirmed: description },
];

export const claims: SeedClaim[] = [
  {
    seq: 98,
    policy: "leratoMotor",
    claimType: "MotorWindscreen",
    status: "Approved",
    incident: {
      date: "2026-09-10",
      place: "Midrand",
      description: "A stone from a truck cracked the windscreen on the N1 near Midrand.",
    },
    claimedAmountCents: 320_000,
    assignedTo: "johan",
    decision: {
      outcome: "Approve",
      comment:
        "Windscreen damage is covered and the quote is fair. Your glass excess of R 1 000 is deducted, so R 2 200 is payable.",
      approvedAmountCents: 320_000,
      by: "johan",
      at: "2026-09-15T09:20:00Z",
    },
    documents: [
      {
        docType: "Quote",
        file: "windscreen-quote-sep.pdf",
        mimeType: "application/pdf",
        sizeBytes: 198_000,
        fields: accepted(
          "Demo Glass Fitment (Pty) Ltd",
          "2026-09-11",
          320_000,
          "Replace windscreen, VW Polo 2019, incl. fitment",
        ),
      },
    ],
    steps: [
      { at: "2026-09-11T15:02:00Z", by: "lerato", action: "Created", to: "Draft" },
      { at: "2026-09-11T15:20:00Z", by: "lerato", action: "Submitted", to: "Submitted" },
      { at: "2026-09-14T07:45:00Z", by: "johan", action: "ReviewStarted", to: "InReview" },
      {
        at: "2026-09-15T09:20:00Z",
        by: "johan",
        action: "Approved",
        to: "Approved",
        comment:
          "Windscreen damage is covered and the quote is fair. Your glass excess of R 1 000 is deducted, so R 2 200 is payable.",
      },
    ],
  },
  {
    seq: 105,
    policy: "siphoBuilding",
    claimType: "HouseholdBuilding",
    status: "Rejected",
    incident: {
      date: "2026-09-20",
      place: "Durban North",
      description: "Damp patches and peeling paint on the bedroom wall.",
    },
    claimedAmountCents: 4_500_000,
    assignedTo: "naledi",
    decision: {
      outcome: "Reject",
      reason: "NotCoveredByPolicy",
      comment:
        "The damage was caused by rising damp over a long time. Gradual damage and wear and tear are not covered by the policy.",
      by: "naledi",
      at: "2026-10-02T11:05:00Z",
    },
    documents: [
      {
        docType: "Quote",
        file: "damp-repair-quote.pdf",
        mimeType: "application/pdf",
        sizeBytes: 240_000,
        fields: accepted(
          "Demo Coastal Builders CC",
          "2026-09-24",
          4_500_000,
          "Damp proofing and replastering of bedroom wall",
        ),
      },
      { docType: "Photo", file: "damp-wall.jpg", mimeType: "image/jpeg", sizeBytes: 1_450_000 },
    ],
    steps: [
      { at: "2026-09-24T18:10:00Z", by: "sipho", action: "Created", to: "Draft" },
      { at: "2026-09-24T18:31:00Z", by: "sipho", action: "Submitted", to: "Submitted" },
      { at: "2026-09-29T08:02:00Z", by: "naledi", action: "ReviewStarted", to: "InReview" },
      {
        at: "2026-10-02T11:05:00Z",
        by: "naledi",
        action: "Rejected",
        to: "Rejected",
        comment:
          "The damage was caused by rising damp over a long time. Gradual damage and wear and tear are not covered by the policy.",
      },
    ],
  },
  {
    seq: 110,
    policy: "siphoBuilding",
    claimType: "HouseholdBuilding",
    status: "Withdrawn",
    incident: {
      date: "2026-10-05",
      place: "Durban North",
      description: "A burst geyser pipe leaked into the ceiling.",
    },
    claimedAmountCents: 680_000,
    documents: [
      {
        docType: "Invoice",
        file: "plumber-invoice.pdf",
        mimeType: "application/pdf",
        sizeBytes: 150_000,
        fields: accepted(
          "Demo Plumbing Durban (Pty) Ltd",
          "2026-10-06",
          680_000,
          "Repair burst geyser pipe and replace ceiling board",
        ),
      },
    ],
    steps: [
      { at: "2026-10-06T10:00:00Z", by: "sipho", action: "Created", to: "Draft" },
      { at: "2026-10-06T10:12:00Z", by: "sipho", action: "Submitted", to: "Submitted" },
      {
        at: "2026-10-07T16:40:00Z",
        by: "sipho",
        action: "Withdrawn",
        to: "Withdrawn",
        comment: "The plumber's guarantee covered the repair.",
      },
    ],
  },
  {
    seq: 117,
    policy: "leratoContents",
    claimType: "HouseholdContents",
    status: "InReview",
    incident: {
      date: "2026-11-02",
      place: "Soweto",
      description:
        "A power surge when the electricity came back after load-shedding damaged the TV.",
    },
    claimedAmountCents: 1_299_900,
    flags: ["LowConfidence", "ChangedByPolicyholder"],
    assignedTo: "johan",
    documents: [
      {
        docType: "Invoice",
        file: "tv-invoice.pdf",
        mimeType: "application/pdf",
        sizeBytes: 176_000,
        fields: [
          {
            name: "supplier",
            suggested: "Demo Electronics Rosebank",
            confidence: 0.96,
            confirmed: "Demo Electronics Rosebank",
          },
          {
            name: "documentDate",
            suggested: "2026-11-03",
            confidence: 0.94,
            confirmed: "2026-11-03",
          },
          // The AI misread the total; the policyholder corrected it (S8 design).
          { name: "totalAmount", suggested: 1_209_900, confidence: 0.62, confirmed: 1_299_900 },
          {
            name: "description",
            suggested: '55" LED TV',
            confidence: 0.81,
            confirmed: '55" LED TV, Samsung',
          },
        ],
      },
      { docType: "Photo", file: "tv-damage.jpg", mimeType: "image/jpeg", sizeBytes: 2_100_000 },
    ],
    steps: [
      { at: "2026-11-03T17:30:00Z", by: "lerato", action: "Created", to: "Draft" },
      { at: "2026-11-03T17:52:00Z", by: "lerato", action: "Submitted", to: "Submitted" },
      { at: "2026-11-21T06:30:00Z", by: "johan", action: "ReviewStarted", to: "InReview" },
    ],
  },
  {
    seq: 119,
    policy: "siphoBuilding",
    claimType: "HouseholdBuilding",
    status: "Submitted",
    // Reported more than 30 days after it happened (BR2).
    incident: {
      date: "2026-10-15",
      place: "Durban North",
      description: "Strong winds lifted roof sheets above the garage and rain came in.",
    },
    claimedAmountCents: 8_640_000,
    flags: ["LateNotification"],
    documents: [
      {
        docType: "Quote",
        file: "roof-repair-quote.pdf",
        mimeType: "application/pdf",
        sizeBytes: 260_000,
        fields: accepted(
          "Demo Roofing KZN (Pty) Ltd",
          "2026-11-26",
          8_640_000,
          "Replace 14 roof sheets and flashing above garage",
        ),
      },
      { docType: "Photo", file: "roof-damage.jpg", mimeType: "image/jpeg", sizeBytes: 2_600_000 },
    ],
    steps: [
      { at: "2026-11-28T09:10:00Z", by: "sipho", action: "Created", to: "Draft" },
      { at: "2026-11-28T09:41:00Z", by: "sipho", action: "Submitted", to: "Submitted" },
    ],
  },
  {
    seq: 123,
    policy: "leratoMotor",
    claimType: "MotorWindscreen",
    status: "MoreInfoNeeded",
    incident: {
      date: "2026-11-18",
      time: "07:40",
      place: "Randburg",
      description:
        "A stone hit my windscreen on the N1 and caused a long crack on the driver's side.",
    },
    claimedAmountCents: 485_000,
    assignedTo: "johan",
    decision: {
      outcome: "RequestMoreInfo",
      comment: "Please upload a clear photo of the whole windscreen showing the crack.",
      by: "johan",
      at: "2026-11-22T08:14:00Z",
    },
    documents: [
      {
        docType: "Quote",
        file: "glass-quote.pdf",
        mimeType: "application/pdf",
        sizeBytes: 220_000,
        fields: accepted(
          "Demo Glass Fitment (Pty) Ltd",
          "2026-11-19",
          485_000,
          "Replace windscreen, VW Polo 2019, incl. fitment",
        ),
      },
      { docType: "Photo", file: "crack-photo.jpg", mimeType: "image/jpeg", sizeBytes: 1_800_000 },
    ],
    steps: [
      { at: "2026-11-19T14:48:00Z", by: "lerato", action: "Created", to: "Draft" },
      { at: "2026-11-19T15:02:00Z", by: "lerato", action: "Submitted", to: "Submitted" },
      { at: "2026-11-21T06:30:00Z", by: "johan", action: "ReviewStarted", to: "InReview" },
      {
        at: "2026-11-22T08:14:00Z",
        by: "johan",
        action: "MoreInfoRequested",
        to: "MoreInfoNeeded",
        comment: "Please upload a clear photo of the whole windscreen showing the crack.",
      },
    ],
  },
  {
    seq: 124,
    policy: "leratoMotor",
    claimType: "MotorWindscreen",
    status: "Submitted",
    // Same policy and incident date as CS-2026-000123 (BR16).
    incident: {
      date: "2026-11-18",
      place: "Randburg",
      description: "Windscreen crack from a stone on the N1.",
    },
    claimedAmountCents: 485_000,
    flags: ["PossibleDuplicate"],
    documents: [
      {
        docType: "Quote",
        file: "glass-quote-2.pdf",
        mimeType: "application/pdf",
        sizeBytes: 215_000,
        fields: accepted(
          "Demo Glass Fitment (Pty) Ltd",
          "2026-11-29",
          485_000,
          "Replace windscreen, VW Polo 2019, incl. fitment",
        ),
      },
    ],
    steps: [
      { at: "2026-11-29T19:05:00Z", by: "lerato", action: "Created", to: "Draft" },
      { at: "2026-11-29T19:20:00Z", by: "lerato", action: "Submitted", to: "Submitted" },
    ],
  },
  {
    policy: "leratoMotor",
    claimType: "MotorAccident",
    status: "Draft",
    incident: {
      date: "2026-11-25",
      place: "Sandton",
      description: "Another car reversed into my car in a parking lot.",
    },
    claimedAmountCents: 0,
    documents: [],
    steps: [{ at: "2026-11-25T12:00:00Z", by: "lerato", action: "Created", to: "Draft" }],
  },
];
