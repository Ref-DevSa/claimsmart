import { describe, expect, it } from "vitest";
import { appInfo } from "../../src/appInfo";

describe("T-SETUP-5 api workspace runs tests", () => {
  it("reports the app name from the shared package", () => {
    expect(appInfo()).toEqual({ name: "ClaimSmart", service: "api" });
  });
});
