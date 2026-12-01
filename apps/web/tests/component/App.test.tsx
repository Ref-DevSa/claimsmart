import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../../src/App";

describe("T-SETUP-6 web workspace renders components", () => {
  it("shows the app name as the main heading", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "ClaimSmart" })).toBeInTheDocument();
  });
});
