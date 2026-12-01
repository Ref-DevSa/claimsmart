import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { createLogger } from "../../src/logger";
import { Claim } from "../../src/models";
import { testConfig } from "../helpers/auth";
import { authFor, createClaim, createPolicy, createUser } from "../helpers/factories";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

const api = () =>
  request(createApp({ config: testConfig, logger: createLogger({ level: "silent" }) }));

// Lerato (A) and Sipho (B) are two policyholders. B must never see or change A's data.
async function twoPolicyholders() {
  const a = await createUser("Policyholder", "Person A");
  const b = await createUser("Policyholder", "Person B");
  const policyA = await createPolicy(a._id);
  const draftA = await createClaim(policyA);
  const submittedA = await createClaim(policyA, {
    status: "Submitted",
    claimNumber: "CS-2026-001000",
  });
  return { policyA, draftA, submittedA, authA: await authFor(a), authB: await authFor(b) };
}

describe("T-SEC-5 another policyholder's records answer 404 (BR13)", () => {
  it("T-SEC-5a reading the claim", async () => {
    const { submittedA, authB } = await twoPolicyholders();
    const res = await api().get(`/api/claims/${submittedA.id}`).set("Authorization", authB);
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe("We couldn't find that claim.");
  });

  it("T-SEC-5b changing or deleting the Draft", async () => {
    const { draftA, authB } = await twoPolicyholders();
    expect(
      (
        await api()
          .patch(`/api/claims/${draftA.id}`)
          .set("Authorization", authB)
          .send({ claimedAmountCents: 1 })
      ).status,
    ).toBe(404);
    expect(
      (await api().delete(`/api/claims/${draftA.id}`).set("Authorization", authB)).status,
    ).toBe(404);
    expect(await Claim.findById(draftA.id)).not.toBeNull();
  });

  it("T-SEC-5c submitting, withdrawing or replying", async () => {
    const { draftA, submittedA, authB } = await twoPolicyholders();
    expect(
      (
        await api()
          .post(`/api/claims/${draftA.id}/submit`)
          .set("Authorization", authB)
          .send({ declarationAccepted: true })
      ).status,
    ).toBe(404);
    expect(
      (
        await api()
          .post(`/api/claims/${submittedA.id}/withdraw`)
          .set("Authorization", authB)
          .send({})
      ).status,
    ).toBe(404);
    expect(
      (
        await api()
          .post(`/api/claims/${submittedA.id}/replies`)
          .set("Authorization", authB)
          .send({ comment: "hi" })
      ).status,
    ).toBe(404);
    expect((await Claim.findById(submittedA.id).lean())?.status).toBe("Submitted");
  });

  it("T-SEC-5d reading the audit trail", async () => {
    const { submittedA, authB } = await twoPolicyholders();
    expect(
      (await api().get(`/api/claims/${submittedA.id}/events`).set("Authorization", authB)).status,
    ).toBe(404);
  });

  it("T-SEC-5e the claims and policies lists never include the other person's", async () => {
    const { authB } = await twoPolicyholders();
    expect((await api().get("/api/claims").set("Authorization", authB)).body).toEqual([]);
    expect((await api().get("/api/policies").set("Authorization", authB)).body).toEqual([]);
  });

  it("T-SEC-5f starting a claim on the other person's policy", async () => {
    const { policyA, authB } = await twoPolicyholders();
    const res = await api()
      .post("/api/claims")
      .set("Authorization", authB)
      .send({ policyId: policyA.id, claimType: "MotorWindscreen" });
    expect(res.status).toBe(404);
  });
});

describe("T-SEC-4 policyholder-only routes refuse assessors", () => {
  it.each([
    ["get", "/api/policies"],
    ["get", "/api/claims"],
    ["post", "/api/claims"],
  ])("%s %s → 403 for an assessor", async (method, path) => {
    const assessor = await authFor(await createUser("Assessor"));
    const res = await api()[method as "get"](path).set("Authorization", assessor);
    expect(res.status).toBe(403);
  });

  it("assessors cannot change a claim through policyholder actions", async () => {
    const { submittedA } = await twoPolicyholders();
    const assessor = await authFor(await createUser("Assessor"));
    expect(
      (
        await api()
          .post(`/api/claims/${submittedA.id}/withdraw`)
          .set("Authorization", assessor)
          .send({})
      ).status,
    ).toBe(403);
  });
});

describe("T-SEC-8 there is no way to change or delete claim events", () => {
  it.each(["patch", "put", "delete"])("%s on the events list does not exist", async (method) => {
    const { submittedA, authA } = await twoPolicyholders();
    const agent = api();
    const path = `/api/claims/${submittedA.id}/events`;
    const res = await agent[method as "patch"](path).set("Authorization", authA).send({});
    expect(res.status).toBe(404);
  });
});

describe("T-SEC-1 the claim routes need a token", () => {
  it.each([
    ["get", "/api/policies"],
    ["get", "/api/claims"],
    ["post", "/api/claims"],
    ["get", "/api/claims/65f000000000000000000000"],
    ["patch", "/api/claims/65f000000000000000000000"],
    ["delete", "/api/claims/65f000000000000000000000"],
    ["post", "/api/claims/65f000000000000000000000/submit"],
    ["post", "/api/claims/65f000000000000000000000/withdraw"],
    ["post", "/api/claims/65f000000000000000000000/replies"],
    ["get", "/api/claims/65f000000000000000000000/events"],
  ])("%s %s → 401", async (method, path) => {
    expect((await api()[method as "get"](path)).status).toBe(401);
  });
});
