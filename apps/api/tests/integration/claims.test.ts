import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { createLogger } from "../../src/logger";
import { Claim, ClaimEvent } from "../../src/models";
import { testConfig } from "../helpers/auth";
import {
  addDocument,
  authFor,
  createClaim,
  createPolicy,
  createUser,
  daysAgo,
} from "../helpers/factories";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

const api = () =>
  request(createApp({ config: testConfig, logger: createLogger({ level: "silent" }) }));

async function policyholderWithPolicy(policy: Parameters<typeof createPolicy>[1] = {}) {
  const user = await createUser("Policyholder", "Lerato Test");
  const p = await createPolicy(user._id, policy);
  return { user, policy: p, auth: await authFor(user) };
}

/** A Draft that is ready to submit: complete incident, amount and a quote. */
async function readyDraft() {
  const ctx = await policyholderWithPolicy();
  const claim = await createClaim(ctx.policy);
  await addDocument(claim, "Quote");
  return { ...ctx, claim };
}

const submit = (id: string, auth: string) =>
  api()
    .post(`/api/claims/${id}/submit`)
    .set("Authorization", auth)
    .send({ declarationAccepted: true });

describe("T-CLM-1 GET /api/policies", () => {
  it("lists only my own policies, including the glass excess", async () => {
    const me = await policyholderWithPolicy();
    const other = await createUser();
    await createPolicy(other._id);
    const res = await api().get("/api/policies").set("Authorization", me.auth);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      policyNumber: me.policy.policyNumber,
      type: "Motor",
      status: "Active",
      excessCents: 500_000,
      glassExcessCents: 100_000,
    });
  });
});

describe("T-CLM-2 POST /api/claims creates a Draft (BR1)", () => {
  it("creates a Draft with no claim number and writes a Created event", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const res = await api()
      .post("/api/claims")
      .set("Authorization", auth)
      .send({ policyId: policy.id, claimType: "MotorWindscreen" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      status: "Draft",
      claimNumber: null,
      claimType: "MotorWindscreen",
    });
    const events = await ClaimEvent.find({ claimId: res.body.id }).lean();
    expect(events.map((e) => e.action)).toEqual(["Created"]);
  });

  it("T-BR1-1 refuses another person's policy with 404", async () => {
    const { auth } = await policyholderWithPolicy();
    const stranger = await createUser();
    const theirs = await createPolicy(stranger._id);
    const res = await api()
      .post("/api/claims")
      .set("Authorization", auth)
      .send({ policyId: theirs.id, claimType: "MotorWindscreen" });
    expect(res.status).toBe(404);
  });

  it("T-BR1-2 refuses a policy that is not Active", async () => {
    const { policy, auth } = await policyholderWithPolicy({ status: "Lapsed" });
    const res = await api()
      .post("/api/claims")
      .set("Authorization", auth)
      .send({ policyId: policy.id, claimType: "MotorWindscreen" });
    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({
      code: "POLICY_NOT_ACTIVE",
      message: "This policy is not active",
    });
  });

  it("T-BR1-3 refuses a claim type that doesn't match the policy type", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const res = await api()
      .post("/api/claims")
      .set("Authorization", auth)
      .send({ policyId: policy.id, claimType: "HouseholdContents" });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("CLAIM_TYPE_NOT_ALLOWED");
  });
});

describe("T-CLM-3 PATCH /api/claims/:id updates a Draft", () => {
  it("saves incident details and the claimed amount", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy);
    const res = await api()
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({
        incident: {
          date: daysAgo(2),
          time: "07:40",
          place: "Midrand",
          description: "Crack across the windscreen.",
        },
        claimedAmountCents: 320_000,
      });
    expect(res.status).toBe(200);
    expect(res.body.claim.incident).toMatchObject({
      date: daysAgo(2),
      time: "07:40",
      place: "Midrand",
    });
    expect(res.body.claim.claimedAmountCents).toBe(320_000);
    expect(res.body.notices).toEqual([]);
  });

  it("T-BR2-1 refuses an incident date in the future", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy);
    const res = await api()
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ incident: { date: daysAgo(-1) } });
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toEqual([
      { path: "incident.date", message: "The incident date can't be in the future." },
    ]);
  });

  it("T-BR2-2 refuses a date outside the cover period, naming the period", async () => {
    const { policy, auth } = await policyholderWithPolicy({
      coverStart: "2026-03-01",
      coverEnd: "2027-02-28",
    });
    const claim = await createClaim(policy, { incidentDate: "2026-03-05" });
    const res = await api()
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ incident: { date: "2026-02-20" } });
    expect(res.status).toBe(422);
    expect(res.body.error.fields[0].message).toBe(
      "This date is outside your policy's cover period (01 Mar 2026 to 28 Feb 2027).",
    );
  });

  it("T-BR2-3 warns (but saves) when the incident was more than 30 days ago", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy);
    const res = await api()
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ incident: { date: daysAgo(31) } });
    expect(res.status).toBe(200);
    expect(res.body.notices).toEqual([
      {
        code: "LATE_NOTIFICATION",
        message:
          "You are reporting this more than 30 days after it happened. Your claim can still be submitted, but the assessor may ask why it was reported late.",
      },
    ]);
  });

  it("T-BR16-1 warns (but saves) about a possible duplicate", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    await createClaim(policy, {
      status: "Submitted",
      claimNumber: "CS-2026-000123",
      incidentDate: daysAgo(5),
    });
    const draft = await createClaim(policy);
    const res = await api()
      .patch(`/api/claims/${draft.id}`)
      .set("Authorization", auth)
      .send({ incident: { date: daysAgo(5) } });
    expect(res.status).toBe(200);
    expect(res.body.notices).toContainEqual({
      code: "POSSIBLE_DUPLICATE",
      message:
        "You already have a claim for this policy on this date (CS-2026-000123). Are you sure this is a different incident?",
    });
  });

  it("does not call a withdrawn or rejected claim a duplicate", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    await createClaim(policy, {
      status: "Withdrawn",
      claimNumber: "CS-2026-000200",
      incidentDate: daysAgo(5),
    });
    const draft = await createClaim(policy);
    const res = await api()
      .patch(`/api/claims/${draft.id}`)
      .set("Authorization", auth)
      .send({ incident: { date: daysAgo(5) } });
    expect(res.body.notices).toEqual([]);
  });

  it("T-BR15-1 refuses a claimed amount above the sum insured", async () => {
    const { policy, auth } = await policyholderWithPolicy({ sumInsuredCents: 1_000_000 });
    const claim = await createClaim(policy);
    const res = await api()
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ claimedAmountCents: 1_000_001 });
    expect(res.status).toBe(422);
    expect(res.body.error.fields[0]).toEqual({
      path: "claimedAmountCents",
      message: "The amount can't be more than your sum insured of R 10 000,00.",
    });
  });

  it("T-BR15-2 refuses amounts that are not whole cents", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy);
    const res = await api()
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ claimedAmountCents: 100.5 });
    expect(res.status).toBe(400);
  });

  it("T-BR19-1 refuses a description over 2 000 characters and keeps HTML as text", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy);
    const tooLong = await api()
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ incident: { description: "x".repeat(2001) } });
    expect(tooLong.status).toBe(400);
    const html = await api()
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ incident: { description: "<script>alert(1)</script>" } });
    expect(html.body.claim.incident.description).toBe("<script>alert(1)</script>");
  });

  it("refuses fields the policyholder may not set (status, claim number, flags)", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy);
    const res = await api()
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ status: "Approved", flags: [], claimNumber: "CS-2026-999999" });
    expect(res.status).toBe(400);
    expect((await Claim.findById(claim.id).lean())?.status).toBe("Draft");
  });
});

describe("T-CLM-4 DELETE /api/claims/:id deletes a Draft", () => {
  it("deletes my Draft", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy);
    expect((await api().delete(`/api/claims/${claim.id}`).set("Authorization", auth)).status).toBe(
      204,
    );
    expect(await Claim.findById(claim.id)).toBeNull();
  });

  it("T-BR5-1 refuses to delete a submitted claim (409)", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, { status: "Submitted", claimNumber: "CS-2026-000300" });
    const res = await api().delete(`/api/claims/${claim.id}`).set("Authorization", auth);
    expect(res.status).toBe(409);
  });
});

describe("T-CLM-5 POST /api/claims/:id/submit (BR3, PRD 4.2)", () => {
  it("submits a complete Draft: claim number, Submitted, submittedAt and an event", async () => {
    const { claim, auth } = await readyDraft();
    const res = await submit(claim.id, auth);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("Submitted");
    expect(res.body.claimNumber).toMatch(/^CS-\d{4}-\d{6}$/);
    expect(res.body.submittedAt).toBeTruthy();
    const events = await ClaimEvent.find({ claimId: claim.id }).lean();
    expect(events.map((e) => [e.action, e.fromStatus, e.toStatus])).toEqual([
      ["Submitted", "Draft", "Submitted"],
    ]);
  });

  it("T-BR3-1 the claim number never changes afterwards", async () => {
    const { claim, auth } = await readyDraft();
    const first = await submit(claim.id, auth);
    const again = await api().get(`/api/claims/${claim.id}`).set("Authorization", auth);
    expect(again.body.claimNumber).toBe(first.body.claimNumber);
  });

  it("needs the declaration to be accepted (US9)", async () => {
    const { claim, auth } = await readyDraft();
    const res = await api()
      .post(`/api/claims/${claim.id}/submit`)
      .set("Authorization", auth)
      .send({});
    expect(res.status).toBe(400);
  });

  it("refuses to submit without the documents the claim type needs, and lists them", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, { claimType: "MotorAccident" });
    await addDocument(claim, "Quote");
    const res = await submit(claim.id, auth);
    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({
      code: "MISSING_DOCUMENTS",
      message: "Before you can submit, please add: a photo of the damage.",
    });
  });

  it("refuses an incomplete claim and names each missing field", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, { claimedAmountCents: 0, description: "" });
    await addDocument(claim, "Quote");
    const res = await submit(claim.id, auth);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("INCOMPLETE_CLAIM");
    expect(res.body.error.fields.map((f: { path: string }) => f.path).sort()).toEqual([
      "claimedAmountCents",
      "incident.description",
    ]);
  });

  it("needs a SAPS case number for theft or hijacking", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, { claimType: "MotorTheft" });
    await addDocument(claim, "PoliceReport");
    const res = await submit(claim.id, auth);
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toContainEqual({
      path: "incident.sapsCaseNumber",
      message: "This field is required.",
    });
  });

  it("T-BR2-3 flags a late notification when submitted more than 30 days after the incident", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, { incidentDate: daysAgo(40) });
    await addDocument(claim, "Quote");
    const res = await submit(claim.id, auth);
    expect(res.body.flags).toEqual(["LateNotification"]);
  });

  it("T-BR16-1 flags a possible duplicate for the assessor", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    await createClaim(policy, {
      status: "Submitted",
      claimNumber: "CS-2026-000400",
      incidentDate: daysAgo(3),
    });
    const claim = await createClaim(policy, { incidentDate: daysAgo(3) });
    await addDocument(claim, "Quote");
    const res = await submit(claim.id, auth);
    expect(res.status).toBe(200);
    expect(res.body.flags).toEqual(["PossibleDuplicate"]);
  });

  it("gives two claims submitted at the same moment different claim numbers", async () => {
    const a = await readyDraft();
    const b = await readyDraft();
    const [ra, rb] = await Promise.all([submit(a.claim.id, a.auth), submit(b.claim.id, b.auth)]);
    expect(ra.body.claimNumber).not.toBe(rb.body.claimNumber);
  });

  it("T-SEC-6 refuses to submit a claim twice (409)", async () => {
    const { claim, auth } = await readyDraft();
    await submit(claim.id, auth);
    const res = await submit(claim.id, auth);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe("This claim has changed. Please refresh.");
  });
});

describe("T-CLM-6 withdraw (US12)", () => {
  it.each(["Submitted", "MoreInfoNeeded"] as const)("withdraws a %s claim", async (status) => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, { status, claimNumber: "CS-2026-000500" });
    const res = await api()
      .post(`/api/claims/${claim.id}/withdraw`)
      .set("Authorization", auth)
      .send({ comment: "The repair was covered by a guarantee." });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("Withdrawn");
    const event = await ClaimEvent.findOne({ claimId: claim.id }).lean();
    expect(event).toMatchObject({ action: "Withdrawn", fromStatus: status, toStatus: "Withdrawn" });
  });

  it.each(["InReview", "Approved", "Rejected", "Draft"] as const)(
    "T-SEC-7 refuses to withdraw a %s claim (409)",
    async (status) => {
      const { policy, auth } = await policyholderWithPolicy();
      const claim = await createClaim(policy, {
        status,
        claimNumber: status === "Draft" ? undefined : "CS-2026-000501",
      });
      const res = await api()
        .post(`/api/claims/${claim.id}/withdraw`)
        .set("Authorization", auth)
        .send({});
      expect(res.status).toBe(409);
    },
  );

  it("T-EDGE-3 two withdrawals at the same moment: one wins, the other gets 409", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, { status: "Submitted", claimNumber: "CS-2026-000502" });
    const results = await Promise.all(
      [1, 2].map(() =>
        api().post(`/api/claims/${claim.id}/withdraw`).set("Authorization", auth).send({}),
      ),
    );
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await ClaimEvent.countDocuments({ claimId: claim.id })).toBe(1);
  });
});

describe("T-CLM-7 reply to More info needed (US11)", () => {
  it("adds the reply and moves the claim back to In review", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, {
      status: "MoreInfoNeeded",
      claimNumber: "CS-2026-000600",
    });
    const res = await api()
      .post(`/api/claims/${claim.id}/replies`)
      .set("Authorization", auth)
      .send({ comment: "Here is the photo of the whole windscreen." });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("InReview");
    const event = await ClaimEvent.findOne({ claimId: claim.id }).lean();
    expect(event).toMatchObject({
      action: "ReplyAdded",
      toStatus: "InReview",
      comment: "Here is the photo of the whole windscreen.",
    });
  });

  it("refuses an empty reply with the PRD message", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, {
      status: "MoreInfoNeeded",
      claimNumber: "CS-2026-000601",
    });
    const res = await api()
      .post(`/api/claims/${claim.id}/replies`)
      .set("Authorization", auth)
      .send({ comment: "  " });
    expect(res.status).toBe(422);
    expect(res.body.error.message).toBe("Add a comment or a document before sending.");
  });

  it("T-BR5-2 refuses a reply when no more information was asked for (409)", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, { status: "Submitted", claimNumber: "CS-2026-000602" });
    const res = await api()
      .post(`/api/claims/${claim.id}/replies`)
      .set("Authorization", auth)
      .send({ comment: "Extra details." });
    expect(res.status).toBe(409);
  });
});

describe("T-CLM-8 GET /api/claims lists my claims", () => {
  it("lists only my claims, newest first, with Action needed", async () => {
    const { user, policy, auth } = await policyholderWithPolicy();
    const older = await createClaim(policy, {
      status: "MoreInfoNeeded",
      claimNumber: "CS-2026-000700",
    });
    await Claim.updateOne(
      { _id: older._id },
      { $set: { updatedAt: new Date(Date.now() - 60_000) } },
      { timestamps: false },
    );
    const newer = await createClaim(policy);
    const stranger = await policyholderWithPolicy();
    await createClaim(stranger.policy);

    const res = await api().get("/api/claims").set("Authorization", auth);
    expect(res.status).toBe(200);
    expect(res.body.map((c: { id: string }) => c.id)).toEqual([newer.id, older.id]);
    expect(res.body[1]).toMatchObject({ claimNumber: "CS-2026-000700", actionNeeded: true });
    expect(res.body[0]).toMatchObject({ claimNumber: null, status: "Draft", actionNeeded: false });
    expect(user.id).toBeTruthy();
  });
});

describe("T-CLM-9 GET /api/claims/:id", () => {
  it("shows the claim with its policy, applicable excess and documents", async () => {
    const { claim, auth } = await readyDraft();
    const res = await api().get(`/api/claims/${claim.id}`).set("Authorization", auth);
    expect(res.status).toBe(200);
    expect(res.body.policy).toMatchObject({
      excessCents: 500_000,
      glassExcessCents: 100_000,
      applicableExcessCents: 100_000,
    });
    expect(res.body.documents).toHaveLength(1);
    expect(res.body.documents[0]).not.toHaveProperty("blobName");
  });

  it("shows the assessor's request on a More info needed claim", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, {
      status: "MoreInfoNeeded",
      claimNumber: "CS-2026-000800",
    });
    await Claim.updateOne(
      { _id: claim._id },
      {
        $set: {
          decision: {
            outcome: "RequestMoreInfo",
            comment: "Please upload a clear photo.",
            decidedBy: claim.policyholderId,
          },
        },
      },
    );
    const res = await api().get(`/api/claims/${claim.id}`).set("Authorization", auth);
    expect(res.body.actionNeeded).toBe(true);
    expect(res.body.decision).toMatchObject({
      outcome: "RequestMoreInfo",
      comment: "Please upload a clear photo.",
    });
    expect(res.body.decision).not.toHaveProperty("decidedBy");
  });

  it("an assessor can open any submitted claim, but not a Draft", async () => {
    const { policy } = await policyholderWithPolicy();
    const submitted = await createClaim(policy, {
      status: "Submitted",
      claimNumber: "CS-2026-000801",
    });
    const draft = await createClaim(policy);
    const assessor = await authFor(await createUser("Assessor", "Johan Test"));
    expect(
      (await api().get(`/api/claims/${submitted.id}`).set("Authorization", assessor)).status,
    ).toBe(200);
    expect((await api().get(`/api/claims/${draft.id}`).set("Authorization", assessor)).status).toBe(
      404,
    );
  });

  it("answers 404 for a badly formed id", async () => {
    const { auth } = await policyholderWithPolicy();
    expect((await api().get("/api/claims/not-an-id").set("Authorization", auth)).status).toBe(404);
  });
});

describe("T-CLM-10 GET /api/claims/:id/events (BR12)", () => {
  it("policyholders see only events marked visible to them; assessors see all", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const claim = await createClaim(policy, { status: "InReview", claimNumber: "CS-2026-000900" });
    const assessorUser = await createUser("Assessor", "Naledi Test");
    await ClaimEvent.create([
      {
        claimId: claim._id,
        actorId: claim.policyholderId,
        actorRole: "Policyholder",
        action: "Submitted",
        fromStatus: "Draft",
        toStatus: "Submitted",
        visibleToPolicyholder: true,
        createdAt: new Date(Date.now() - 2000),
      },
      {
        claimId: claim._id,
        actorId: assessorUser._id,
        actorRole: "Assessor",
        action: "ReviewTakenOver",
        fromStatus: "InReview",
        toStatus: "InReview",
        visibleToPolicyholder: false,
        createdAt: new Date(Date.now() - 1000),
      },
    ]);
    const mine = await api().get(`/api/claims/${claim.id}/events`).set("Authorization", auth);
    expect(mine.body.map((e: { action: string }) => e.action)).toEqual(["Submitted"]);
    const all = await api()
      .get(`/api/claims/${claim.id}/events`)
      .set("Authorization", await authFor(assessorUser));
    expect(all.body.map((e: { action: string }) => e.action)).toEqual([
      "Submitted",
      "ReviewTakenOver",
    ]);
    expect(all.body[1].actor).toEqual({ name: "Naledi Test", role: "Assessor" });
  });
});

describe("T-BR12-1 every action writes exactly one event", () => {
  it("create → update → submit → withdraw writes Created, Submitted, Withdrawn (updates are not status changes)", async () => {
    const { policy, auth } = await policyholderWithPolicy();
    const created = await api()
      .post("/api/claims")
      .set("Authorization", auth)
      .send({ policyId: policy.id, claimType: "MotorWindscreen" });
    const id = created.body.id;
    await api()
      .patch(`/api/claims/${id}`)
      .set("Authorization", auth)
      .send({
        incident: { date: daysAgo(1), place: "Randburg", description: "Cracked windscreen." },
        claimedAmountCents: 485_000,
      });
    await addDocument((await Claim.findById(id))!, "Quote");
    await submit(id, auth);
    await api().post(`/api/claims/${id}/withdraw`).set("Authorization", auth).send({});
    const events = await ClaimEvent.find({ claimId: id }).sort({ createdAt: 1 }).lean();
    expect(events.map((e) => e.action)).toEqual(["Created", "Submitted", "Withdrawn"]);
    for (const e of events) {
      expect(e).toMatchObject({ actorRole: "Policyholder", visibleToPolicyholder: true });
      expect(e.actorId.toString()).toBeTruthy();
      expect(e.createdAt).toBeInstanceOf(Date);
    }
  });
});
