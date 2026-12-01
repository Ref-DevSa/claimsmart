import { describe, expect, it } from "vitest";
import { MAX_TEXT_LENGTH, freeText } from "../src/index";

// PRD BR19: free text is limited to 2 000 characters.
describe("freeText (BR19)", () => {
  it("limits text to 2 000 characters", () => {
    expect(MAX_TEXT_LENGTH).toBe(2000);
    expect(freeText().safeParse("x".repeat(2000)).success).toBe(true);
    expect(freeText().safeParse("x".repeat(2001)).success).toBe(false);
  });

  it("trims spaces at the start and end", () => {
    expect(freeText().parse("  A stone hit my windscreen.  ")).toBe("A stone hit my windscreen.");
  });

  it("can require a minimum length", () => {
    expect(freeText({ min: 10 }).safeParse("too short").success).toBe(false);
    expect(freeText({ min: 10 }).safeParse("long enough text").success).toBe(true);
  });
});
