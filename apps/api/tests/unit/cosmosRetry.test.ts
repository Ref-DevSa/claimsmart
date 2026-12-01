import { describe, expect, it, vi } from "vitest";
import { withCosmosRetry } from "../../src/db/connection";

// Plan 8.2: Cosmos DB answers "too many requests" (code 16500 / HTTP 429) when the
// free 1 000 RU/s are used up for a moment. We wait briefly and try again.
const throttled = () => Object.assign(new Error("Request rate is large"), { code: 16500 });

describe("T-DB-9 retry when Cosmos DB is busy", () => {
  it("returns the result straight away when there is no error", async () => {
    const fn = vi.fn().mockResolvedValue("ok");
    expect(await withCosmosRetry(fn, { baseDelayMs: 1 })).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("retries a throttled call and then succeeds", async () => {
    const fn = vi.fn().mockRejectedValueOnce(throttled()).mockResolvedValue("ok");
    expect(await withCosmosRetry(fn, { baseDelayMs: 1 })).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("also recognises HTTP 429", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error("busy"), { code: 429 }))
      .mockResolvedValue("ok");
    expect(await withCosmosRetry(fn, { baseDelayMs: 1 })).toBe("ok");
  });

  it("gives up after the maximum number of attempts", async () => {
    const fn = vi.fn().mockRejectedValue(throttled());
    await expect(withCosmosRetry(fn, { attempts: 3, baseDelayMs: 1 })).rejects.toThrow(
      /Request rate is large/,
    );
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("does not retry other errors", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("validation failed"));
    await expect(withCosmosRetry(fn, { baseDelayMs: 1 })).rejects.toThrow(/validation failed/);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
