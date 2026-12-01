import { describe, expect, it } from "vitest";
import { amountPayable, applicableExcess, formatRand, parseRand } from "../src/money";

describe("T-SH-2 money is whole cents, shown the South African way", () => {
  it.each([
    [1_234_567, "R 12 345,67"],
    [485_000, "R 4 850,00"],
    [0, "R 0,00"],
    [5, "R 0,05"],
    [180_000_000, "R 1 800 000,00"],
    [-250_000, "-R 2 500,00"],
  ])("formatRand(%i) → %s", (cents, text) => {
    expect(formatRand(cents)).toBe(text);
  });

  it.each([
    ["12 345,67", 1_234_567],
    ["R 4 850", 485_000],
    ["4850.5", 485_050],
    ["R4 850,00", 485_000],
    ["0,05", 5],
  ])("parseRand(%s) → %i cents", (text, cents) => {
    expect(parseRand(text)).toBe(cents);
  });

  it.each(["", "abc", "12,345,67", "1.2.3", "-5", "12,345"])(
    "parseRand(%s) is not a valid amount",
    (text) => {
      expect(parseRand(text)).toBeNull();
    },
  );

  it("refuses fractions of a cent", () => {
    expect(() => formatRand(1.5)).toThrow(/whole cents/);
  });
});

describe("BR7 amount payable", () => {
  it("is the approved amount minus the excess", () => {
    expect(amountPayable(1_299_900, 250_000)).toBe(1_049_900);
  });

  it("is never less than R0", () => {
    expect(amountPayable(320_000, 500_000)).toBe(0);
    expect(amountPayable(500_000, 500_000)).toBe(0);
  });
});

describe("T-BR7-3 applicable excess", () => {
  const motor = { type: "Motor" as const, excessCents: 500_000, glassExcessCents: 100_000 };
  const household = { type: "Household" as const, excessCents: 250_000 };

  it("uses the glass excess for windscreen claims", () => {
    expect(applicableExcess(motor, "MotorWindscreen")).toBe(100_000);
  });

  it.each(["MotorAccident", "MotorTheft"] as const)("uses the main excess for %s", (claimType) => {
    expect(applicableExcess(motor, claimType)).toBe(500_000);
  });

  it("uses the main excess for household claims", () => {
    expect(applicableExcess(household, "HouseholdContents")).toBe(250_000);
  });
});
