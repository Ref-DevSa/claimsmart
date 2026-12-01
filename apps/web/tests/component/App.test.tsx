import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { renderApp } from "../helpers/renderApp";
import { API, server, signInAs, useFakeApi } from "../helpers/server";

useFakeApi();

describe("T-S1-1 landing page (S1)", () => {
  it("shows the PRD heading, the three points, sign in and the demo accounts", async () => {
    signInAs(null);
    renderApp("/");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Claims made simple. Decisions made by people.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Submit a claim from your phone in minutes")).toBeInTheDocument();
    expect(screen.getByText("AI reads your invoice so you don't retype it")).toBeInTheDocument();
    expect(screen.getByText("A real assessor reviews every claim")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    const demo = screen.getByRole("region", { name: "Try the demo" });
    expect(within(demo).getByRole("button", { name: /Lerato Mokoena/ })).toBeInTheDocument();
    expect(within(demo).getByRole("button", { name: /Johan van Wyk/ })).toBeInTheDocument();
  });

  it("explains how ClaimSmart uses AI (PRD 13)", async () => {
    signInAs(null);
    renderApp("/");
    const section = await screen.findByRole("region", { name: "How we use AI" });
    expect(
      within(section).getByText(/It can misread handwritten, blurry or unusual invoices\./),
    ).toBeInTheDocument();
  });
});

describe("T-S1-2 and T-S1-3 signing in with a demo account", () => {
  it("a policyholder lands on their home screen", async () => {
    signInAs(null);
    renderApp("/");
    await userEvent.click(await screen.findByRole("button", { name: /Lerato Mokoena/ }));
    expect(await screen.findByText("Hello, Lerato")).toBeInTheDocument();
  });

  it("an assessor lands on the claims queue", async () => {
    signInAs(null);
    renderApp("/");
    await userEvent.click(await screen.findByRole("button", { name: /Johan van Wyk/ }));
    expect(await screen.findByRole("heading", { name: "Claims queue" })).toBeInTheDocument();
  });

  it("a failed sign-in shows the PRD message", async () => {
    server.use(http.post(`${API}/dev/token`, () => HttpResponse.json({}, { status: 500 })));
    signInAs(null);
    renderApp("/");
    await userEvent.click(await screen.findByRole("button", { name: /Lerato Mokoena/ }));
    expect(
      await screen.findByText("We couldn't sign you in. Please try again."),
    ).toBeInTheDocument();
  });

  it("signing out returns to the landing page", async () => {
    signInAs("Policyholder");
    renderApp("/policyholder");
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: /Claims made simple/ }),
    ).toBeInTheDocument();
    expect(sessionStorage.getItem("claimsmart.token")).toBeNull();
  });
});

describe("T-NAV navigation rules (plan 11)", () => {
  it("T-NAV-1 signed out: a protected page sends you to S1", async () => {
    signInAs(null);
    renderApp("/policyholder");
    expect(
      await screen.findByRole("heading", { level: 1, name: /Claims made simple/ }),
    ).toBeInTheDocument();
  });

  it("T-NAV-2 signed in: the landing page sends you to your home screen", async () => {
    signInAs("Assessor");
    renderApp("/");
    expect(await screen.findByRole("heading", { name: "Claims queue" })).toBeInTheDocument();
  });

  it("T-NAV-3 the wrong role sees 'You don't have access to this page.'", async () => {
    signInAs("Policyholder");
    renderApp("/assessor");
    expect(await screen.findByText("You don't have access to this page.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to my home page" })).toHaveAttribute(
      "href",
      "/policyholder",
    );
  });

  it("T-NAV-5 an unknown address shows 'We couldn't find that page.'", async () => {
    signInAs(null);
    renderApp("/no-such-page");
    expect(await screen.findByText("We couldn't find that page.")).toBeInTheDocument();
  });

  it("an expired session goes back to sign in", async () => {
    sessionStorage.setItem("claimsmart.token", "expired-token");
    renderApp("/policyholder");
    expect(
      await screen.findByRole("heading", { level: 1, name: /Claims made simple/ }),
    ).toBeInTheDocument();
    expect(sessionStorage.getItem("claimsmart.token")).toBeNull();
  });
});

describe("headers by role (PRD 8.3)", () => {
  it("the policyholder header shows the name and Sign out", async () => {
    signInAs("Policyholder");
    renderApp("/policyholder");
    const header = await screen.findByRole("banner");
    await waitFor(() => expect(within(header).getByText("Lerato Mokoena")).toBeInTheDocument());
    expect(within(header).getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  it("the assessor header shows 'Claims queue' and the assessor's name and role", async () => {
    signInAs("Assessor");
    renderApp("/assessor");
    const header = await screen.findByRole("banner");
    await waitFor(() =>
      expect(within(header).getByText("Johan van Wyk · Assessor")).toBeInTheDocument(),
    );
    expect(within(header).getByRole("link", { name: "Claims queue" })).toBeInTheDocument();
  });
});

describe("T-BR18-1 the fictional-data banner is on every screen", () => {
  it.each([
    [null, "/"],
    [null, "/no-such-page"],
    ["Policyholder", "/policyholder"],
    ["Assessor", "/assessor"],
  ] as const)("signed in as %s at %s", async (role, path) => {
    signInAs(role);
    renderApp(path);
    expect(
      await screen.findByText("Demo app: all people, policies and claims are fictional."),
    ).toBeInTheDocument();
  });
});
