import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { createLogger } from "../../src/logger";
import { Claim, ClaimEvent } from "../../src/models";
import { testConfig } from "../helpers/auth";
import { authFor, createClaim, createPolicy, createUser } from "../helpers/factories";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

const app = createApp({ config: testConfig, logger: createLogger({ level: "silent" }) });
const api = () => request(app);

let seq = 0;
const nextNumber = () => `CS-2026-${String(++seq).padStart(6, "0")}`;

async function people() {
  const lerato = await createUser("Policyholder", "Lerato Mokoena");
  const sipho = await createUser("Policyholder", "Sipho Ndlovu");
  const johan = await createUser("Assessor", "Johan van Wyk");
  const naledi = await createUser("Assessor", "Naledi Khumalo");
  const motor = await createPolicy(lerato._id, {
    sumInsuredCents: 22_000_000,
    excessCents: 500_000,
    glassExcessCents: 100_000,
  });
  const household = await createPolicy(sipho._id, {
    type: "Household",
    sumInsuredCents: 15_000_000,
    excessCents: 250_000,
  });
  return {
    lerato,
    sipho,
    johan,
    naledi,
    motor,
    household,
    asLerato: await authFor(lerato),
    asJohan: await authFor(johan),
    asNaledi: await authFor(naledi),
  };
}

/** A claim in a given status, submitted `daysAgo` days ago. */
async function claimIn(
  policy: Awaited<ReturnType<typeof createPolicy>>,
  status:
    "Draft" | "Submitted" | "InReview" | "MoreInfoNeeded" | "Approved" | "Rejected" | "Withdrawn",
  extra: {
    daysAgo?: number;
    assessor?: { _id: unknown };
    amount?: number;
    claimType?: "MotorWindscreen" | "MotorAccident" | "HouseholdContents";
  } = {},
) {
  const claim = await createClaim(policy, {
    status,
    claimNumber: status === "Draft" ? undefined : nextNumber(),
    claimedAmountCents: extra.amount ?? 485_000,
    claimType: extra.claimType,
  });
  await Claim.updateOne(
    { _id: claim._id },
    {
      $set: {
        submittedAt:
          status === "Draft" ? undefined : new Date(Date.now() - (extra.daysAgo ?? 1) * 86_400_000),
        ...(extra.assessor ? { assignedAssessorId: extra.assessor._id } : {}),
      },
    },
  );
  return claim;
}

const queue = (auth: string, query = "") =>
  api().get(`/api/assessor/claims${query}`).set("Authorization", auth);
const start = (id: string, auth: string, body: object = {}) =>
  api().post(`/api/assessor/claims/${id}/start-review`).set("Authorization", auth).send(body);
const decide = (id: string, auth: string, body: object) =>
  api().post(`/api/assessor/claims/${id}/decision`).set("Authorization", auth).send(body);

describe("T-ASR-1 the claims queue (US13)", () => {
  it("shows every claim except Drafts, oldest submitted first, with what the table needs", async () => {
    const p = await people();
    await claimIn(p.motor, "Draft");
    const newer = await claimIn(p.motor, "Submitted", { daysAgo: 1 });
    const older = await claimIn(p.household, "Submitted", {
      daysAgo: 5,
      claimType: "HouseholdContents",
    });
    const reviewing = await claimIn(p.motor, "InReview", { daysAgo: 3, assessor: p.johan });

    const res = await queue(p.asJohan);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.items.map((c: { id: string }) => c.id)).toEqual([
      older.id,
      reviewing.id,
      newer.id,
    ]);
    expect(res.body.items[0]).toMatchObject({
      claimNumber: older.claimNumber,
      policyholderName: "Sipho Ndlovu",
      claimType: "HouseholdContents",
      claimedAmountCents: 485_000,
      status: "Submitted",
      assignedAssessor: null,
      daysSinceSubmitted: 5,
      flags: [],
    });
    expect(res.body.items[1].assignedAssessor).toMatchObject({ name: "Johan van Wyk" });
  });

  it("pages 20 claims at a time", async () => {
    const p = await people();
    for (let i = 0; i < 23; i++) await claimIn(p.motor, "Submitted", { daysAgo: i + 1 });
    const first = await queue(p.asJohan);
    expect(first.body).toMatchObject({ page: 1, pageSize: 20, total: 23 });
    expect(first.body.items).toHaveLength(20);
    const second = await queue(p.asJohan, "?page=2");
    expect(second.body.items).toHaveLength(3);
  });

  it("can sort by amount", async () => {
    const p = await people();
    await claimIn(p.motor, "Submitted", { amount: 100_000 });
    await claimIn(p.motor, "Submitted", { amount: 900_000 });
    const res = await queue(p.asJohan, "?sort=amountHigh");
    expect(res.body.items.map((c: { claimedAmountCents: number }) => c.claimedAmountCents)).toEqual(
      [900_000, 100_000],
    );
  });
});

describe("T-ASR-2 queue filters", () => {
  it("filters by one or more statuses", async () => {
    const p = await people();
    await claimIn(p.motor, "Submitted");
    await claimIn(p.motor, "InReview", { assessor: p.johan });
    await claimIn(p.motor, "Approved");
    const res = await queue(p.asJohan, "?status=Submitted,InReview");
    expect(res.body.items.map((c: { status: string }) => c.status).sort()).toEqual([
      "InReview",
      "Submitted",
    ]);
  });

  it("filters by claim type and by 'assigned to me'", async () => {
    const p = await people();
    await claimIn(p.motor, "InReview", { assessor: p.johan, claimType: "MotorWindscreen" });
    await claimIn(p.motor, "InReview", { assessor: p.naledi, claimType: "MotorWindscreen" });
    await claimIn(p.household, "Submitted", { claimType: "HouseholdContents" });
    expect((await queue(p.asJohan, "?claimType=MotorWindscreen")).body.total).toBe(2);
    const mine = await queue(p.asJohan, "?assigned=me");
    expect(mine.body.total).toBe(1);
    expect(mine.body.items[0].assignedAssessor.name).toBe("Johan van Wyk");
  });

  it("searches by claim number, even part of it", async () => {
    const p = await people();
    const target = await claimIn(p.motor, "Submitted");
    await claimIn(p.motor, "Submitted");
    const res = await queue(p.asJohan, `?q=${target.claimNumber!.slice(-3)}`);
    expect(res.body.items.map((c: { id: string }) => c.id)).toEqual([target.id]);
  });

  it("treats search text literally (no pattern tricks)", async () => {
    const p = await people();
    await claimIn(p.motor, "Submitted");
    expect((await queue(p.asJohan, "?q=.*")).body.total).toBe(0);
  });

  it("refuses unknown filter values (400)", async () => {
    const p = await people();
    expect((await queue(p.asJohan, "?status=Draft")).status).toBe(400);
    expect((await queue(p.asJohan, "?sort=random")).status).toBe(400);
    expect((await queue(p.asJohan, "?page=0")).status).toBe(400);
  });
});

describe("T-ASR-3 summary tiles", () => {
  it("counts Submitted, In review, More info needed, and decided this week", async () => {
    const p = await people();
    await claimIn(p.motor, "Submitted");
    await claimIn(p.motor, "Submitted");
    await claimIn(p.motor, "InReview", { assessor: p.johan });
    await claimIn(p.motor, "MoreInfoNeeded", { assessor: p.johan });
    const recent = await claimIn(p.motor, "Approved");
    const old = await claimIn(p.motor, "Rejected");
    await Claim.updateOne(
      { _id: recent._id },
      {
        $set: {
          decision: {
            outcome: "Approve",
            comment: "All in order.",
            decidedBy: p.johan._id,
            decidedAt: new Date(),
          },
        },
      },
    );
    await Claim.updateOne(
      { _id: old._id },
      {
        $set: {
          decision: {
            outcome: "Reject",
            reason: "Other",
            comment: "Not covered here.",
            decidedBy: p.johan._id,
            decidedAt: new Date(Date.now() - 30 * 86_400_000),
          },
        },
      },
    );
    const res = await api().get("/api/assessor/summary").set("Authorization", p.asJohan);
    expect(res.body).toEqual({ submitted: 2, inReview: 1, moreInfoNeeded: 1, decidedThisWeek: 1 });
  });
});

describe("T-BR20 starting and taking over a review", () => {
  it("T-BR20-1 starting a review moves Submitted → In review and assigns me", async () => {
    const p = await people();
    const claim = await claimIn(p.motor, "Submitted");
    const res = await start(claim.id, p.asJohan);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "InReview",
      assignedAssessor: { name: "Johan van Wyk" },
    });
    const event = await ClaimEvent.findOne({ claimId: claim._id }).lean();
    expect(event).toMatchObject({
      action: "ReviewStarted",
      fromStatus: "Submitted",
      toStatus: "InReview",
      actorRole: "Assessor",
    });
  });

  it("T-EDGE-2 two assessors at the same moment: one wins, the other is told", async () => {
    const p = await people();
    const claim = await claimIn(p.motor, "Submitted");
    const [a, b] = await Promise.all([start(claim.id, p.asJohan), start(claim.id, p.asNaledi)]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const loser = a.status === 409 ? a : b;
    expect(loser.body.error).toEqual({
      code: "REVIEW_TAKEN",
      message: "Another assessor has just started this review.",
    });
    expect(await ClaimEvent.countDocuments({ claimId: claim._id })).toBe(1);
  });

  it("another assessor's review can't be started again without taking it over", async () => {
    const p = await people();
    const claim = await claimIn(p.motor, "InReview", { assessor: p.naledi });
    const res = await start(claim.id, p.asJohan);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("REVIEW_TAKEN");
  });

  it("T-BR20-2 taking over reassigns the claim and records it (assessors only see that event)", async () => {
    const p = await people();
    const claim = await claimIn(p.motor, "InReview", { assessor: p.naledi });
    const res = await start(claim.id, p.asJohan, { takeOver: true });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "InReview",
      assignedAssessor: { name: "Johan van Wyk" },
    });
    const event = await ClaimEvent.findOne({
      claimId: claim._id,
      action: "ReviewTakenOver",
    }).lean();
    expect(event).toMatchObject({
      fromStatus: "InReview",
      toStatus: "InReview",
      visibleToPolicyholder: false,
    });
    const timeline = await api()
      .get(`/api/claims/${claim.id}/events`)
      .set("Authorization", p.asLerato);
    expect(timeline.body.map((e: { action: string }) => e.action)).not.toContain("ReviewTakenOver");
  });

  it("starting my own review again changes nothing", async () => {
    const p = await people();
    const claim = await claimIn(p.motor, "InReview", { assessor: p.johan });
    expect((await start(claim.id, p.asJohan)).status).toBe(200);
    expect(await ClaimEvent.countDocuments({ claimId: claim._id })).toBe(0);
  });

  it.each(["Draft", "Approved", "Rejected", "Withdrawn"] as const)(
    "a %s claim can't be reviewed",
    async (status) => {
      const p = await people();
      const claim = await claimIn(p.motor, status);
      expect([404, 409]).toContain((await start(claim.id, p.asJohan)).status);
    },
  );
});

describe("T-BR6 decisions need the right details", () => {
  async function inMyReview(overrides: Parameters<typeof claimIn>[2] = {}) {
    const p = await people();
    const claim = await claimIn(p.motor, "InReview", { assessor: p.johan, ...overrides });
    return { ...p, claim };
  }

  it("T-BR6-1 every decision needs a comment of at least 10 characters", async () => {
    const { claim, asJohan } = await inMyReview();
    const res = await decide(claim.id, asJohan, { outcome: "RequestMoreInfo", comment: "Photo?" });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toContainEqual({
      path: "comment",
      message: "Please write at least 10 characters.",
    });
  });

  it("T-BR6-2 a rejection needs a reason from the list", async () => {
    const { claim, asJohan } = await inMyReview();
    const missing = await decide(claim.id, asJohan, {
      outcome: "Reject",
      comment: "Not covered by this policy.",
    });
    expect(missing.status).toBe(400);
    const bad = await decide(claim.id, asJohan, {
      outcome: "Reject",
      reason: "BadVibes",
      comment: "Not covered by this policy.",
    });
    expect(bad.status).toBe(400);
  });

  it("T-BR6-3 an approval needs an amount above R0 and no higher than the sum insured", async () => {
    const { claim, asJohan } = await inMyReview();
    expect(
      (
        await decide(claim.id, asJohan, {
          outcome: "Approve",
          approvedAmountCents: 0,
          comment: "Approved in full.",
        })
      ).status,
    ).toBe(400);
    const tooHigh = await decide(claim.id, asJohan, {
      outcome: "Approve",
      approvedAmountCents: 22_000_001,
      comment: "Approved in full.",
    });
    expect(tooHigh.status).toBe(422);
    expect(tooHigh.body.error.fields[0]).toEqual({
      path: "approvedAmountCents",
      message: "The approved amount can't be more than the sum insured of R 220 000,00.",
    });
  });

  it("T-BR6-4 only a claim In review can be decided, and only by the assessor reviewing it", async () => {
    const p = await people();
    const submitted = await claimIn(p.motor, "Submitted");
    expect(
      (
        await decide(submitted.id, p.asJohan, {
          outcome: "RequestMoreInfo",
          comment: "Please send a photo.",
        })
      ).status,
    ).toBe(409);
    const naledis = await claimIn(p.motor, "InReview", { assessor: p.naledi });
    const res = await decide(naledis.id, p.asJohan, {
      outcome: "RequestMoreInfo",
      comment: "Please send a photo.",
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("REVIEW_TAKEN");
  });

  it("rejects: status, reason, comment and an event the policyholder sees", async () => {
    const { claim, asJohan, asLerato } = await inMyReview();
    const res = await decide(claim.id, asJohan, {
      outcome: "Reject",
      reason: "IncidentOutsideCoverPeriod",
      comment: "The incident was before your cover started.",
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "Rejected",
      decision: { outcome: "Reject", reason: "IncidentOutsideCoverPeriod" },
    });
    const mine = await api().get(`/api/claims/${claim.id}`).set("Authorization", asLerato);
    expect(mine.body.decision).toMatchObject({
      reason: "IncidentOutsideCoverPeriod",
      comment: "The incident was before your cover started.",
    });
    expect(
      await ClaimEvent.findOne({ claimId: claim._id, action: "Rejected" }).lean(),
    ).toMatchObject({ visibleToPolicyholder: true, toStatus: "Rejected" });
  });

  it("asks for more information: More info needed, with the request shown to the policyholder", async () => {
    const { claim, asJohan, asLerato } = await inMyReview();
    const res = await decide(claim.id, asJohan, {
      outcome: "RequestMoreInfo",
      comment: "Please upload a clear photo of the whole windscreen.",
    });
    expect(res.body.status).toBe("MoreInfoNeeded");
    const mine = await api().get(`/api/claims/${claim.id}`).set("Authorization", asLerato);
    expect(mine.body).toMatchObject({
      actionNeeded: true,
      decision: { outcome: "RequestMoreInfo" },
    });
  });

  it("decisions are final: an approved claim can't be decided again", async () => {
    const { claim, asJohan } = await inMyReview();
    await decide(claim.id, asJohan, {
      outcome: "Approve",
      approvedAmountCents: 485_000,
      comment: "Approved in full.",
    });
    expect(
      (
        await decide(claim.id, asJohan, {
          outcome: "Reject",
          reason: "Other",
          comment: "Changed my mind.",
        })
      ).status,
    ).toBe(409);
  });
});

describe("T-BR7 amount payable", () => {
  it("T-BR7-1 approved amount minus the applicable excess (glass excess for windscreen)", async () => {
    const p = await people();
    const claim = await claimIn(p.motor, "InReview", {
      assessor: p.johan,
      claimType: "MotorWindscreen",
    });
    const res = await decide(claim.id, p.asJohan, {
      outcome: "Approve",
      approvedAmountCents: 485_000,
      comment: "Quote is fair. Approved.",
    });
    expect(res.body.decision).toMatchObject({
      approvedAmountCents: 485_000,
      amountPayableCents: 385_000,
    });
  });

  it("T-BR7-2 an approved amount at or below the excess pays R0", async () => {
    const p = await people();
    const claim = await claimIn(p.motor, "InReview", {
      assessor: p.johan,
      claimType: "MotorAccident",
    });
    const res = await decide(claim.id, p.asJohan, {
      outcome: "Approve",
      approvedAmountCents: 320_000,
      comment: "Covered, but below the excess.",
    });
    expect(res.body.decision.amountPayableCents).toBe(0);
  });
});

describe("T-EDGE-3 a policyholder withdraws while an assessor starts the review", () => {
  it("one wins, the other gets 409", async () => {
    const p = await people();
    const claim = await claimIn(p.motor, "Submitted");
    const [w, s] = await Promise.all([
      api().post(`/api/claims/${claim.id}/withdraw`).set("Authorization", p.asLerato).send({}),
      start(claim.id, p.asJohan),
    ]);
    expect([w.status, s.status].sort()).toEqual([200, 409]);
    expect(await ClaimEvent.countDocuments({ claimId: claim._id })).toBe(1);
  });
});

describe("T-US18-1 and the assessor's view of a claim", () => {
  it("assessors see the policyholder's name, the assigned assessor and who decided", async () => {
    const p = await people();
    const claim = await claimIn(p.motor, "InReview", { assessor: p.johan });
    await decide(claim.id, p.asJohan, {
      outcome: "Approve",
      approvedAmountCents: 100_000,
      comment: "Approved in part.",
    });
    const res = await api().get(`/api/claims/${claim.id}`).set("Authorization", p.asJohan);
    expect(res.body).toMatchObject({
      policyholder: { name: "Lerato Mokoena" },
      assignedAssessor: { name: "Johan van Wyk" },
      decision: { decidedBy: p.johan.id },
    });
    const mine = await api().get(`/api/claims/${claim.id}`).set("Authorization", p.asLerato);
    expect(mine.body).not.toHaveProperty("policyholder");
    expect(mine.body).not.toHaveProperty("assignedAssessor");
  });
});

describe("T-SEC-4b assessor routes refuse policyholders, and need a token", () => {
  it.each([
    ["get", "/api/assessor/claims"],
    ["get", "/api/assessor/summary"],
    ["post", "/api/assessor/claims/65f000000000000000000000/start-review"],
    ["post", "/api/assessor/claims/65f000000000000000000000/decision"],
  ])("%s %s", async (method, path) => {
    const p = await people();
    const agent = api();
    expect(
      (await agent[method as "get"](path).set("Authorization", p.asLerato).send({})).status,
    ).toBe(403);
    expect((await api()[method as "get"](path).send({})).status).toBe(401);
  });
});
