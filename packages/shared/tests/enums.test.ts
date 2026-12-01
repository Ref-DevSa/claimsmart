import { describe, expect, it } from "vitest";
import { APP_NAME, ClaimStatus, ClaimType, DocType, Role } from "../src/index";

// T-SETUP-4: the key terms from PRD 1.7 and plan Section 3.4, exactly.
describe("T-SETUP-4 shared enums", () => {
  it("ClaimStatus has the PRD 4.3 life cycle", () => {
    expect(Object.values(ClaimStatus)).toEqual([
      "Draft",
      "Submitted",
      "InReview",
      "MoreInfoNeeded",
      "Approved",
      "Rejected",
      "Withdrawn",
    ]);
  });

  it("ClaimType has the five motor and household types", () => {
    expect(Object.values(ClaimType)).toEqual([
      "MotorAccident",
      "MotorTheft",
      "MotorWindscreen",
      "HouseholdBuilding",
      "HouseholdContents",
    ]);
  });

  it("Role has exactly Policyholder and Assessor", () => {
    expect(Object.values(Role)).toEqual(["Policyholder", "Assessor"]);
  });

  it("DocType has the supporting document types", () => {
    expect(Object.values(DocType)).toEqual(["Invoice", "Quote", "Photo", "PoliceReport", "Other"]);
  });

  it("enum objects cannot be changed at run time", () => {
    for (const e of [ClaimStatus, ClaimType, Role, DocType]) {
      expect(Object.isFrozen(e)).toBe(true);
    }
  });
});

describe("T-SETUP-5 shared workspace runs tests", () => {
  it("exports the app name", () => {
    expect(APP_NAME).toBe("ClaimSmart");
  });
});
