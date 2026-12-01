import {
  daysBetween,
  missingDocuments,
  todayInSouthAfrica,
  type ClaimType,
  type DocType,
} from "@claimsmart/shared";
import { http, HttpResponse } from "msw";
import { API } from "./server";

// An in-memory stand-in for the ClaimSmart API, for screen tests only. It keeps
// the same shapes and the same rules the screens rely on (the real API's own
// tests prove the server side). Fictional data only.

const FIELD_NAMES = ["supplier", "documentDate", "totalAmount", "description"] as const;

export function policyFixtures() {
  return [
    {
      id: "pol-motor",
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
      id: "pol-contents",
      policyNumber: "HHC-200871",
      type: "Household",
      status: "Active",
      coverStart: "2026-06-01",
      coverEnd: "2027-05-31",
      sumInsuredCents: 15_000_000,
      excessCents: 250_000,
      glassExcessCents: null,
      insuredItem: { address: "12 Vilakazi Street, Soweto", cover: "Contents" },
    },
    {
      id: "pol-lapsed",
      policyNumber: "MOT-100990",
      type: "Motor",
      status: "Lapsed",
      coverStart: "2025-07-01",
      coverEnd: "2026-06-30",
      sumInsuredCents: 38_000_000,
      excessCents: 400_000,
      glassExcessCents: 75_000,
      insuredItem: {
        make: "Toyota",
        model: "Corolla Cross",
        year: 2021,
        registration: "GP 456-789",
      },
    },
  ];
}

type Policy = ReturnType<typeof policyFixtures>[number];

export interface FakeField {
  name: string;
  suggestedValue: string | number | null;
  confidence: number | null;
  lowConfidence: boolean;
  confirmedValue: string | number | null;
  changedByPolicyholder: boolean;
}

export interface FakeDocument {
  id: string;
  docType: DocType;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  extraction: { status: string; analysedAt: string | null; fields: FakeField[] } | null;
}

export interface FakeClaim {
  id: string;
  claimNumber: string | null;
  claimType: ClaimType;
  status: string;
  policyId: string;
  incident: {
    date: string | null;
    time: string | null;
    place: string | null;
    description: string | null;
    sapsCaseNumber: string | null;
  };
  claimedAmountCents: number;
  flags: string[];
  decision: null | {
    outcome: string;
    reason: string | null;
    comment: string;
    approvedAmountCents: number | null;
    amountPayableCents: number | null;
    decidedAt: string;
  };
  documents: FakeDocument[];
  events: Array<{
    id: string;
    action: string;
    fromStatus: string | null;
    toStatus: string | null;
    comment: string | null;
    actor: { name: string; role: string };
    createdAt: string;
  }>;
  submittedAt: string | null;
  updatedAt: string;
  version: number;
  policyholderName: string;
  assignedAssessor: { id: string; name: string } | null;
}

/** The suggestions the fake AI "reads" from any invoice or quote. */
export const FAKE_SUGGESTIONS: Array<[string, string | number, number]> = [
  ["supplier", "Demo Glass Fitment (Pty) Ltd", 0.97],
  ["documentDate", "2026-11-19", 0.95],
  ["totalAmount", 485_000, 0.62],
  ["description", "Replace windscreen, VW Polo 2019", 0.88],
];

const doneFields = (): FakeField[] =>
  FAKE_SUGGESTIONS.map(([name, value, confidence]) => ({
    name,
    suggestedValue: value,
    confidence,
    lowConfidence: confidence < 0.8,
    confirmedValue: null,
    changedByPolicyholder: false,
  }));

export function confirmedDocument(docType: DocType = "Quote", total = 485_000): FakeDocument {
  return {
    id: `doc-${Math.random().toString(36).slice(2, 8)}`,
    docType,
    originalFileName: "glass-quote.pdf",
    mimeType: "application/pdf",
    sizeBytes: 220_000,
    uploadedAt: "2026-11-19T15:00:00Z",
    extraction: {
      status: "Done",
      analysedAt: "2026-11-19T15:00:05Z",
      fields: doneFields().map((f) => {
        const value = f.name === "totalAmount" ? total : f.suggestedValue;
        return {
          ...f,
          suggestedValue: value,
          confirmedValue: value,
          confidence: 0.95,
          lowConfidence: false,
        };
      }),
    },
  };
}

export function createFakeClaimsApi() {
  const policies: Policy[] = policyFixtures();
  const claims = new Map<string, FakeClaim>();
  let counter = 0;
  /** Documents that are "being read" turn Done (or Failed) on the next GET, like the real background job. */
  const pendingReads = new Set<string>();

  function addClaim(overrides: Partial<FakeClaim> = {}): FakeClaim {
    counter++;
    const claim: FakeClaim = {
      id: overrides.id ?? `claim-${counter}`,
      claimNumber: null,
      claimType: "MotorWindscreen",
      status: "Draft",
      policyId: "pol-motor",
      incident: { date: null, time: null, place: null, description: null, sapsCaseNumber: null },
      claimedAmountCents: 0,
      flags: [],
      decision: null,
      documents: [],
      events: [],
      submittedAt: null,
      updatedAt: new Date(Date.now() + counter).toISOString(),
      version: 0,
      policyholderName: "Lerato Mokoena",
      assignedAssessor: null,
      ...overrides,
    };
    claims.set(claim.id, claim);
    return claim;
  }

  const policyOf = (claim: FakeClaim) => policies.find((p) => p.id === claim.policyId)!;
  const applicableExcess = (claim: FakeClaim) => {
    const p = policyOf(claim);
    return claim.claimType === "MotorWindscreen" && p.glassExcessCents !== null
      ? p.glassExcessCents
      : p.excessCents;
  };

  function settleReads(claim: FakeClaim) {
    for (const doc of claim.documents) {
      if (doc.extraction?.status === "Pending" && pendingReads.has(doc.id)) {
        pendingReads.delete(doc.id);
        doc.extraction = doc.originalFileName.includes("unreadable")
          ? { status: "Failed", analysedAt: new Date().toISOString(), fields: [] }
          : { status: "Done", analysedAt: new Date().toISOString(), fields: doneFields() };
      }
    }
  }

  const detail = (claim: FakeClaim) => ({
    id: claim.id,
    claimNumber: claim.claimNumber,
    claimType: claim.claimType,
    status: claim.status,
    incidentDate: claim.incident.date,
    claimedAmountCents: claim.claimedAmountCents,
    actionNeeded: claim.status === "MoreInfoNeeded",
    updatedAt: claim.updatedAt,
    policy: { ...policyOf(claim), applicableExcessCents: applicableExcess(claim) },
    incident: claim.incident,
    flags: claim.flags,
    decision: claim.decision,
    documents: claim.documents,
    submittedAt: claim.submittedAt,
    createdAt: claim.updatedAt,
    version: claim.version,
    policyholder: { name: claim.policyholderName },
    assignedAssessor: claim.assignedAssessor,
  });

  const summary = (claim: FakeClaim) => ({
    id: claim.id,
    claimNumber: claim.claimNumber,
    claimType: claim.claimType,
    status: claim.status,
    incidentDate: claim.incident.date,
    claimedAmountCents: claim.claimedAmountCents,
    actionNeeded: claim.status === "MoreInfoNeeded",
    updatedAt: claim.updatedAt,
  });

  const notFound = () =>
    HttpResponse.json(
      { error: { code: "CLAIM_NOT_FOUND", message: "We couldn't find that claim." } },
      { status: 404 },
    );
  const changed = () =>
    HttpResponse.json(
      { error: { code: "CLAIM_CHANGED", message: "This claim has changed. Please refresh." } },
      { status: 409 },
    );
  const rule = (
    code: string,
    message: string,
    fields: Array<{ path: string; message: string }> = [],
  ) => HttpResponse.json({ error: { code, message, fields } }, { status: 422 });
  const event = (
    claim: FakeClaim,
    action: string,
    toStatus: string,
    comment: string | null = null,
  ) =>
    claim.events.push({
      id: `ev-${claim.events.length + 1}`,
      action,
      fromStatus: claim.status,
      toStatus,
      comment,
      actor: { name: "Lerato Mokoena", role: "Policyholder" },
      createdAt: new Date().toISOString(),
    });

  /** Adds a document the way POST /claims/:id/documents does. */
  function upload(
    claimId: string,
    file: { name: string; size: number; type: string },
    docType: DocType,
  ): FakeDocument {
    const claim = claims.get(claimId)!;
    const readable = docType === "Invoice" || docType === "Quote";
    const doc: FakeDocument = {
      id: `doc-${claim.documents.length + 1}`,
      docType,
      originalFileName: file.name,
      mimeType: file.type || "application/pdf",
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
      extraction: readable
        ? { status: "Pending", analysedAt: null, fields: [] }
        : { status: "Skipped", analysedAt: null, fields: [] },
    };
    if (readable) pendingReads.add(doc.id);
    claim.documents.push(doc);
    claim.events.push({
      id: `ev-doc-${doc.id}`,
      action: "DocumentAdded",
      fromStatus: claim.status,
      toStatus: claim.status,
      comment: `${docType}: ${file.name}`,
      actor: { name: "Lerato Mokoena", role: "Policyholder" },
      createdAt: new Date().toISOString(),
    });
    return doc;
  }

  const JOHAN = { id: "u-johan", name: "Johan van Wyk" };
  /** Set to true to make the next "Start review" lose a race to another assessor (E2). */
  const race = { next: false };
  const taken = () =>
    HttpResponse.json(
      {
        error: { code: "REVIEW_TAKEN", message: "Another assessor has just started this review." },
      },
      { status: 409 },
    );
  const daysSince = (iso: string | null) =>
    iso ? Math.round((Date.now() - Date.parse(iso)) / 86_400_000) : null;
  const assessorEvent = (
    claim: FakeClaim,
    action: string,
    toStatus: string,
    comment: string | null = null,
  ) =>
    claim.events.push({
      id: `ev-${claim.events.length + 1}`,
      action,
      fromStatus: claim.status,
      toStatus,
      comment,
      actor: { name: JOHAN.name, role: "Assessor" },
      createdAt: new Date().toISOString(),
    });

  const assessorHandlers = [
    http.get(`${API}/assessor/summary`, () => {
      const all = [...claims.values()];
      const count = (status: string) => all.filter((c) => c.status === status).length;
      return HttpResponse.json({
        submitted: count("Submitted"),
        inReview: count("InReview"),
        moreInfoNeeded: count("MoreInfoNeeded"),
        decidedThisWeek: all.filter((c) => ["Approved", "Rejected"].includes(c.status)).length,
      });
    }),

    http.get(`${API}/assessor/claims`, ({ request }) => {
      const url = new URL(request.url);
      const statuses = (url.searchParams.get("status") ?? "").split(",").filter(Boolean);
      const claimType = url.searchParams.get("claimType");
      const q = url.searchParams.get("q");
      const page = Number(url.searchParams.get("page") ?? 1);
      const sort = url.searchParams.get("sort") ?? "oldest";
      let list = [...claims.values()].filter((c) => c.status !== "Draft");
      if (statuses.length) list = list.filter((c) => statuses.includes(c.status));
      if (claimType) list = list.filter((c) => c.claimType === claimType);
      if (url.searchParams.get("assigned") === "me")
        list = list.filter((c) => c.assignedAssessor?.id === JOHAN.id);
      if (q) list = list.filter((c) => (c.claimNumber ?? "").includes(q));
      list.sort((a, b) => {
        if (sort === "amountHigh") return b.claimedAmountCents - a.claimedAmountCents;
        if (sort === "amountLow") return a.claimedAmountCents - b.claimedAmountCents;
        const order = (a.submittedAt ?? "").localeCompare(b.submittedAt ?? "");
        return sort === "newest" ? -order : order;
      });
      const items = list.slice((page - 1) * 20, page * 20).map((c) => ({
        id: c.id,
        claimNumber: c.claimNumber,
        policyholderName: c.policyholderName,
        claimType: c.claimType,
        incidentDate: c.incident.date,
        claimedAmountCents: c.claimedAmountCents,
        flags: c.flags,
        status: c.status,
        assignedAssessor: c.assignedAssessor,
        submittedAt: c.submittedAt,
        daysSinceSubmitted: daysSince(c.submittedAt),
      }));
      return HttpResponse.json({ page, pageSize: 20, total: list.length, items });
    }),

    http.post(`${API}/assessor/claims/:id/start-review`, async ({ params, request }) => {
      const claim = claims.get(String(params.id));
      if (!claim) return notFound();
      const { takeOver } = (await request.json()) as { takeOver?: boolean };
      if (race.next) {
        race.next = false;
        claim.status = "InReview";
        claim.assignedAssessor = { id: "u-naledi", name: "Naledi Khumalo" };
        return taken();
      }
      if (claim.status === "Submitted") {
        assessorEvent(claim, "ReviewStarted", "InReview");
        claim.status = "InReview";
        claim.assignedAssessor = JOHAN;
      } else if (claim.assignedAssessor?.id !== JOHAN.id) {
        if (!takeOver) return taken();
        assessorEvent(claim, "ReviewTakenOver", claim.status);
        claim.assignedAssessor = JOHAN;
      }
      return HttpResponse.json(detail(claim));
    }),

    http.post(`${API}/assessor/claims/:id/decision`, async ({ params, request }) => {
      const claim = claims.get(String(params.id));
      if (!claim) return notFound();
      if (claim.status !== "InReview") return changed();
      const body = (await request.json()) as {
        outcome: string;
        comment?: string;
        reason?: string;
        approvedAmountCents?: number;
      };
      if (!body.comment || body.comment.trim().length < 10) {
        return HttpResponse.json(
          {
            error: {
              code: "VALIDATION_FAILED",
              message: "Some details are missing or not valid.",
              fields: [{ path: "comment", message: "Please write at least 10 characters." }],
            },
          },
          { status: 400 },
        );
      }
      const next =
        body.outcome === "Approve"
          ? "Approved"
          : body.outcome === "Reject"
            ? "Rejected"
            : "MoreInfoNeeded";
      const approved = body.approvedAmountCents ?? null;
      claim.decision = {
        outcome: body.outcome,
        reason: body.reason ?? null,
        comment: body.comment,
        approvedAmountCents: approved,
        amountPayableCents:
          approved === null ? null : Math.max(0, approved - applicableExcess(claim)),
        decidedAt: new Date().toISOString(),
      };
      assessorEvent(
        claim,
        body.outcome === "Approve"
          ? "Approved"
          : body.outcome === "Reject"
            ? "Rejected"
            : "MoreInfoRequested",
        next,
        body.comment,
      );
      claim.status = next;
      return HttpResponse.json(detail(claim));
    }),
  ];

  const handlers = [
    http.get(`${API}/policies`, () => HttpResponse.json(policies)),

    http.get(`${API}/claims`, () =>
      HttpResponse.json(
        [...claims.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(summary),
      ),
    ),

    http.post(`${API}/claims`, async ({ request }) => {
      const body = (await request.json()) as { policyId: string; claimType: ClaimType };
      const claim = addClaim({
        policyId: body.policyId,
        claimType: body.claimType,
        id: "new-claim",
      });
      event(claim, "Created", "Draft");
      return HttpResponse.json(detail(claim), { status: 201 });
    }),

    http.get(`${API}/claims/:id`, ({ params }) => {
      const claim = claims.get(String(params.id));
      if (!claim) return notFound();
      settleReads(claim);
      return HttpResponse.json(detail(claim));
    }),

    http.patch(`${API}/claims/:id`, async ({ params, request }) => {
      const claim = claims.get(String(params.id));
      if (!claim) return notFound();
      if (claim.status !== "Draft") return changed();
      const body = (await request.json()) as {
        incident?: Partial<FakeClaim["incident"]>;
        claimedAmountCents?: number;
      };
      const today = todayInSouthAfrica();
      if (body.incident?.date && body.incident.date > today) {
        return rule("INVALID_CLAIM_DETAILS", "The incident date can't be in the future.", [
          { path: "incident.date", message: "The incident date can't be in the future." },
        ]);
      }
      claim.incident = { ...claim.incident, ...body.incident };
      if (body.claimedAmountCents !== undefined) claim.claimedAmountCents = body.claimedAmountCents;
      claim.version++;
      const notices = [];
      if (claim.incident.date && daysBetween(claim.incident.date, today) > 30) {
        notices.push({
          code: "LATE_NOTIFICATION",
          message:
            "You are reporting this more than 30 days after it happened. Your claim can still be submitted, but the assessor may ask why it was reported late.",
        });
      }
      return HttpResponse.json({ claim: detail(claim), notices });
    }),

    http.delete(`${API}/claims/:id`, ({ params }) => {
      if (!claims.delete(String(params.id))) return notFound();
      return new HttpResponse(null, { status: 204 });
    }),

    http.post(`${API}/claims/:id/submit`, ({ params }) => {
      const claim = claims.get(String(params.id));
      if (!claim) return notFound();
      if (claim.status !== "Draft") return changed();
      const readable = claim.documents.filter(
        (d) => d.docType === "Invoice" || d.docType === "Quote",
      );
      if (
        readable.some(
          (d) =>
            d.extraction?.status === "Pending" ||
            FIELD_NAMES.some(
              (n) => d.extraction?.fields.find((f) => f.name === n)?.confirmedValue == null,
            ),
        )
      ) {
        return rule(
          "UNCONFIRMED_FIELDS",
          "Please confirm or correct every suggested detail before you continue.",
        );
      }
      const missing = missingDocuments(
        claim.claimType,
        claim.documents.map((d) => d.docType),
      );
      if (missing.length)
        return rule(
          "MISSING_DOCUMENTS",
          `Before you can submit, please add: ${missing.join(" and ")}.`,
        );
      event(claim, "Submitted", "Submitted");
      claim.status = "Submitted";
      claim.claimNumber = "CS-2026-000125";
      claim.submittedAt = new Date().toISOString();
      return HttpResponse.json(detail(claim));
    }),

    http.post(`${API}/claims/:id/withdraw`, ({ params }) => {
      const claim = claims.get(String(params.id));
      if (!claim) return notFound();
      if (!["Submitted", "MoreInfoNeeded"].includes(claim.status)) return changed();
      event(claim, "Withdrawn", "Withdrawn");
      claim.status = "Withdrawn";
      return HttpResponse.json(detail(claim));
    }),

    http.post(`${API}/claims/:id/replies`, async ({ params, request }) => {
      const claim = claims.get(String(params.id));
      if (!claim) return notFound();
      if (claim.status !== "MoreInfoNeeded") return changed();
      const { comment } = (await request.json()) as { comment?: string };
      const added = claim.events.some((e) => e.action === "DocumentAdded");
      if (!comment?.trim() && !added)
        return rule("EMPTY_REPLY", "Add a comment or a document before sending.");
      event(claim, "ReplyAdded", "InReview", comment ?? null);
      claim.status = "InReview";
      return HttpResponse.json(detail(claim));
    }),

    http.get(`${API}/claims/:id/events`, ({ params }) => {
      const claim = claims.get(String(params.id));
      if (!claim) return notFound();
      return HttpResponse.json(claim.events);
    }),

    http.post(`${API}/claims/:id/documents`, async ({ params, request }) => {
      const claim = claims.get(String(params.id));
      if (!claim) return notFound();
      if (!["Draft", "MoreInfoNeeded"].includes(claim.status)) return changed();
      const form = await request.formData();
      const docType = String(form.get("docType")) as DocType;
      const file = form.get("file") as File;
      const readable = docType === "Invoice" || docType === "Quote";
      const doc: FakeDocument = {
        id: `doc-${claim.documents.length + 1}`,
        docType,
        originalFileName: file.name,
        mimeType: file.type || "application/pdf",
        sizeBytes: file.size,
        uploadedAt: new Date().toISOString(),
        extraction: readable
          ? { status: "Pending", analysedAt: null, fields: [] }
          : { status: "Skipped", analysedAt: null, fields: [] },
      };
      if (readable) pendingReads.add(doc.id);
      claim.documents.push(doc);
      claim.events.push({
        id: `ev-doc-${doc.id}`,
        action: "DocumentAdded",
        fromStatus: claim.status,
        toStatus: claim.status,
        comment: `${docType}: ${file.name}`,
        actor: { name: "Lerato Mokoena", role: "Policyholder" },
        createdAt: new Date().toISOString(),
      });
      return HttpResponse.json(doc, { status: 201 });
    }),

    http.put(`${API}/claims/:id/documents/:docId/fields`, async ({ params, request }) => {
      const claim = claims.get(String(params.id));
      const doc = claim?.documents.find((d) => d.id === params.docId);
      if (!claim || !doc) return notFound();
      const { fields } = (await request.json()) as {
        fields: Array<{ name: string; value: string | number }>;
      };
      const existing = doc.extraction!.fields;
      doc.extraction!.fields = FIELD_NAMES.map((name) => {
        const before = existing.find((f) => f.name === name) ?? {
          name,
          suggestedValue: null,
          confidence: null,
          lowConfidence: false,
          confirmedValue: null,
          changedByPolicyholder: false,
        };
        const given = fields.find((f) => f.name === name);
        if (!given) return before;
        return {
          ...before,
          confirmedValue: given.value,
          changedByPolicyholder:
            before.suggestedValue !== null && before.suggestedValue !== given.value,
        };
      });
      if (claim.status === "Draft") {
        claim.claimedAmountCents = claim.documents.reduce((sum, d) => {
          const total = d.extraction?.fields.find((f) => f.name === "totalAmount")?.confirmedValue;
          return sum + (typeof total === "number" ? total : 0);
        }, 0);
      }
      return HttpResponse.json(doc);
    }),

    http.post(`${API}/claims/:id/documents/:docId/extraction`, ({ params }) => {
      const claim = claims.get(String(params.id));
      const doc = claim?.documents.find((d) => d.id === params.docId);
      if (!claim || !doc) return notFound();
      doc.originalFileName = doc.originalFileName.replace("unreadable", "readable");
      doc.extraction = { status: "Pending", analysedAt: null, fields: [] };
      pendingReads.add(doc.id);
      return HttpResponse.json(doc, { status: 202 });
    }),

    http.get(`${API}/claims/:id/documents/:docId/link`, () =>
      HttpResponse.json({
        url: "http://localhost:3001/api/files/fake-signed-link",
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
      }),
    ),
  ];

  return { handlers: [...assessorHandlers, ...handlers], claims, policies, addClaim, upload, race };
}
