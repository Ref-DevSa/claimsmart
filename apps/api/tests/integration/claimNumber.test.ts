import { describe, expect, it } from "vitest";
import { nextClaimNumber, setClaimNumberCounter } from "../../src/models";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

describe("T-DB-8 claim numbers (BR3)", () => {
  it("starts at CS-2026-000001 and counts up", async () => {
    expect(await nextClaimNumber(2026)).toBe("CS-2026-000001");
    expect(await nextClaimNumber(2026)).toBe("CS-2026-000002");
  });

  it("keeps a separate count for each year", async () => {
    await nextClaimNumber(2026);
    expect(await nextClaimNumber(2027)).toBe("CS-2027-000001");
  });

  it("never hands out the same number twice, even when 20 claims submit at once", async () => {
    const numbers = await Promise.all(Array.from({ length: 20 }, () => nextClaimNumber(2026)));
    expect(new Set(numbers).size).toBe(20);
    expect([...numbers].sort().at(-1)).toBe("CS-2026-000020");
  });

  it("continues after the numbers already used by seed data", async () => {
    await setClaimNumberCounter(2026, 124);
    expect(await nextClaimNumber(2026)).toBe("CS-2026-000125");
  });
});
