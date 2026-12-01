import { describe, expect, it } from "vitest";
import {
  checkIncidentDate,
  claimTypesFor,
  isClaimedAmountAllowed,
  isLateNotification,
  missingDocuments,
  requiredDocuments,
} from "../src/claimRules";
import { daysBetween, formatDate, todayInSouthAfrica } from "../src/dates";

describe("BR1 claim types must match the policy type", () => {
  it("motor policies offer accident, theft or hijacking, and windscreen", () => {
    expect(claimTypesFor("Motor")).toEqual(["MotorAccident", "MotorTheft", "MotorWindscreen"]);
  });

  it("household policies offer building damage and contents", () => {
    expect(claimTypesFor("Household")).toEqual(["HouseholdBuilding", "HouseholdContents"]);
  });
});

describe("dates are South African calendar days", () => {
  it("uses South African time to decide what 'today' is", () => {
    // 23:30 UTC on 30 Nov is already 01:30 on 1 Dec in Johannesburg (UTC+2).
    expect(todayInSouthAfrica(new Date("2026-11-30T23:30:00Z"))).toBe("2026-12-01");
  });

  it("counts whole days between two dates", () => {
    expect(daysBetween("2026-11-01", "2026-12-01")).toBe(30);
    expect(daysBetween("2026-02-28", "2026-03-01")).toBe(1);
  });

  it("formats dates as on the screens", () => {
    expect(formatDate("2026-03-01")).toBe("01 Mar 2026");
  });
});

describe("T-BR2 incident date", () => {
  const cover = { coverStart: "2026-03-01", coverEnd: "2027-02-28" };

  it("T-BR2-1 refuses a date in the future", () => {
    expect(checkIncidentDate("2026-12-02", cover, "2026-12-01")).toBe("future");
  });

  it("T-BR2-2 refuses a date outside the cover period", () => {
    expect(checkIncidentDate("2026-02-28", cover, "2026-12-01")).toBe("outsideCover");
  });

  it("accepts the first and last day of cover and today", () => {
    expect(checkIncidentDate("2026-03-01", cover, "2026-12-01")).toBeNull();
    expect(checkIncidentDate("2026-12-01", cover, "2026-12-01")).toBeNull();
    expect(checkIncidentDate("2027-02-28", cover, "2027-03-05")).toBeNull();
  });

  it("T-BR2-3 more than 30 days before reporting is a late notification", () => {
    expect(isLateNotification("2026-10-31", "2026-12-01")).toBe(true);
  });

  it("T-BR2-4 exactly 30 days is not late", () => {
    expect(isLateNotification("2026-11-01", "2026-12-01")).toBe(false);
  });
});

describe("T-BR15 claimed amount", () => {
  it("must be more than R0", () => {
    expect(isClaimedAmountAllowed(0, 22_000_000)).toBe(false);
  });

  it("can be up to the sum insured, not above", () => {
    expect(isClaimedAmountAllowed(22_000_000, 22_000_000)).toBe(true);
    expect(isClaimedAmountAllowed(22_000_001, 22_000_000)).toBe(false);
  });
});

describe("PRD 4.2 documents required to submit", () => {
  it("windscreen needs a quote or an invoice", () => {
    expect(missingDocuments("MotorWindscreen", [])).toEqual(["a quote or invoice"]);
    expect(missingDocuments("MotorWindscreen", ["Invoice"])).toEqual([]);
    expect(missingDocuments("MotorWindscreen", ["Quote"])).toEqual([]);
  });

  it("accident needs a quote or invoice and a photo of the damage", () => {
    expect(missingDocuments("MotorAccident", ["Quote"])).toEqual(["a photo of the damage"]);
    expect(missingDocuments("MotorAccident", ["Quote", "Photo"])).toEqual([]);
  });

  it("theft or hijacking needs a police report", () => {
    expect(missingDocuments("MotorTheft", ["Invoice"])).toEqual(["a police report"]);
    expect(missingDocuments("MotorTheft", ["PoliceReport"])).toEqual([]);
  });

  it("building damage needs a quote or invoice and a photo", () => {
    expect(missingDocuments("HouseholdBuilding", [])).toEqual([
      "a quote or invoice",
      "a photo of the damage",
    ]);
  });

  it("contents needs an invoice or quote", () => {
    expect(missingDocuments("HouseholdContents", ["Photo"])).toEqual(["a quote or invoice"]);
  });
});

describe("PRD 4.2 the full list of required documents (S4 checklist)", () => {
  it("lists every requirement for a claim type, in order", () => {
    expect(requiredDocuments("MotorAccident").map((r) => r.label)).toEqual([
      "a quote or invoice",
      "a photo of the damage",
    ]);
    expect(requiredDocuments("MotorTheft")[0]!.anyOf).toEqual(["PoliceReport"]);
  });
});
