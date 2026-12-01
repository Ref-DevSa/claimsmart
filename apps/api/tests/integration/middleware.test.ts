import express from "express";
import request from "supertest";
import { z } from "zod";
import { describe, expect, it } from "vitest";
import { freeText } from "@claimsmart/shared";
import { errorHandler, notFound } from "../../src/middleware/errorHandler";
import { validate } from "../../src/middleware/validate";
import { createLogger } from "../../src/logger";

const logger = createLogger({ level: "silent" });

// A small app that uses only the middleware under test.
function testApp() {
  const app = express();
  app.use(express.json());
  const body = z.strictObject({ place: z.string().min(1), description: freeText() });
  app.post("/echo", validate({ body }), (req, res) => {
    res.json(req.body);
  });
  app.get("/boom", () => {
    throw new Error("database password is hunter2 at line 42");
  });
  app.get("/boom-async", async () => {
    throw new Error("async failure with internal details");
  });
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}

describe("T-SEC-11 input validation", () => {
  it("accepts a valid body", async () => {
    const res = await request(testApp())
      .post("/echo")
      .send({ place: "Randburg", description: "A stone hit my windscreen." });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ place: "Randburg", description: "A stone hit my windscreen." });
  });

  it("T-SEC-11a rejects unknown fields", async () => {
    const res = await request(testApp())
      .post("/echo")
      .send({ place: "Randburg", description: "ok", status: "Approved" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
  });

  it("T-SEC-11b rejects free text over 2 000 characters and names the field", async () => {
    const res = await request(testApp())
      .post("/echo")
      .send({ place: "Randburg", description: "x".repeat(2001) });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual([expect.objectContaining({ path: "description" })]);
  });

  it("accepts free text of exactly 2 000 characters", async () => {
    const res = await request(testApp())
      .post("/echo")
      .send({ place: "Randburg", description: "x".repeat(2000) });
    expect(res.status).toBe(200);
  });

  it("T-SEC-11c keeps HTML as plain text and answers as JSON, never HTML", async () => {
    const html = '<script>alert("x")</script>';
    const res = await request(testApp()).post("/echo").send({ place: "Soweto", description: html });
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(res.body.description).toBe(html);
  });

  it("rejects a missing required field", async () => {
    const res = await request(testApp()).post("/echo").send({ description: "ok" });
    expect(res.status).toBe(400);
    expect(res.body.error.fields[0].path).toBe("place");
  });
});

describe("T-API-2 unexpected errors", () => {
  it.each(["/boom", "/boom-async"])(
    "%s answers 500 with the PRD message and no internal details",
    async (path) => {
      const res = await request(testApp()).get(path);
      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        error: { code: "INTERNAL", message: "Something went wrong on our side. Please try again." },
      });
      expect(JSON.stringify(res.body)).not.toMatch(/hunter2|internal details|at line/);
    },
  );
});
