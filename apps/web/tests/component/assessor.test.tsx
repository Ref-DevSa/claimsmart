import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { confirmedDocument, createFakeClaimsApi, type FakeClaim } from "../helpers/fakeClaimsApi";
import { renderApp } from "../helpers/renderApp";
import { API, server, signInAs, useFakeApi } from "../helpers/server";

useFakeApi();

let fake: ReturnType<typeof createFakeClaimsApi>;
beforeEach(() => {
  fake = createFakeClaimsApi();
  server.use(...fake.handlers);
  signInAs("Assessor");
});

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
const incident = {
  date: "2026-11-18",
  time: null,
  place: "Randburg",
  description: "Crack across the windscreen.",
  sapsCaseNumber: null,
};
const JOHAN = { id: "u-johan", name: "Johan van Wyk" };
const NALEDI = { id: "u-naledi", name: "Naledi Khumalo" };

function claim(overrides: Partial<FakeClaim>) {
  return fake.addClaim({
    incident,
    claimedAmountCents: 485_000,
    submittedAt: daysAgo(2),
    ...overrides,
  });
}

describe("S7 Claims queue (US13)", () => {
  beforeEach(() => {
    claim({
      id: "q1",
      claimNumber: "CS-2026-000119",
      status: "Submitted",
      policyholderName: "Sipho Ndlovu",
      claimType: "HouseholdBuilding",
      policyId: "pol-contents",
      flags: ["LateNotification"],
      submittedAt: daysAgo(3),
      claimedAmountCents: 8_640_000,
    });
    claim({
      id: "q2",
      claimNumber: "CS-2026-000124",
      status: "Submitted",
      flags: ["PossibleDuplicate"],
      submittedAt: daysAgo(2),
    });
    claim({
      id: "q3",
      claimNumber: "CS-2026-000117",
      status: "InReview",
      assignedAssessor: JOHAN,
      submittedAt: daysAgo(28),
    });
    claim({
      id: "q4",
      claimNumber: "CS-2026-000098",
      status: "Approved",
      submittedAt: daysAgo(81),
    });
    claim({
      id: "q5",
      claimNumber: "CS-2026-000110",
      status: "Withdrawn",
      submittedAt: daysAgo(56),
    });
  });

  const rows = async () => {
    const table = await screen.findByRole("table", { name: "Claims" });
    return within(table).getAllByRole("row").slice(1);
  };

  it("T-S7-1 shows the summary tiles", async () => {
    renderApp("/assessor");
    const tiles = await screen.findByRole("region", { name: "Summary" });
    await waitFor(() =>
      expect(within(tiles).getByText("Submitted").nextSibling).toHaveTextContent("2"),
    );
    expect(within(tiles).getByText("In review").nextSibling).toHaveTextContent("1");
  });

  it("T-S7-2 opens on open claims only, oldest first, with flags, owner and days (question 21e)", async () => {
    renderApp("/assessor");
    const list = await rows();
    expect(list.map((r) => within(r).getAllByRole("cell")[0]!.textContent)).toEqual([
      "CS-2026-000117",
      "CS-2026-000119",
      "CS-2026-000124",
    ]);
    expect(list[1]).toHaveTextContent("Sipho Ndlovu");
    expect(list[1]).toHaveTextContent("Late notification");
    expect(list[1]).toHaveTextContent("R 86 400,00");
    expect(list[0]).toHaveTextContent("Johan van Wyk");
    expect(list[2]).toHaveTextContent("Unassigned");
  });

  it("T-NAV-6 filters live in the web address, e.g. ?status=Approved", async () => {
    renderApp("/assessor?status=Approved");
    const list = await rows();
    expect(list).toHaveLength(1);
    expect(list[0]).toHaveTextContent("CS-2026-000098");
    expect(screen.getByLabelText("Status")).toHaveValue("Approved");
  });

  it("T-S7-3 changing the status filter updates the list", async () => {
    renderApp("/assessor");
    await rows();
    await userEvent.selectOptions(screen.getByLabelText("Status"), "Withdrawn");
    await waitFor(async () => expect(await rows()).toHaveLength(1));
    expect((await rows())[0]).toHaveTextContent("CS-2026-000110");
  });

  it("T-S7-4 'Assigned to me' and claim number search", async () => {
    renderApp("/assessor");
    await rows();
    await userEvent.click(screen.getByRole("checkbox", { name: "Assigned to me" }));
    await waitFor(async () => expect(await rows()).toHaveLength(1));
    await userEvent.click(screen.getByRole("checkbox", { name: "Assigned to me" }));
    await userEvent.type(screen.getByLabelText("Search claim number"), "124{Enter}");
    await waitFor(async () =>
      expect((await rows()).map((r) => within(r).getAllByRole("cell")[0]!.textContent)).toEqual([
        "CS-2026-000124",
      ]),
    );
  });

  it("T-S7-5 no matches: the PRD message and 'Clear filters'", async () => {
    renderApp("/assessor?q=999");
    expect(await screen.findByText("No claims match these filters.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await rows()).toHaveLength(3);
  });

  it("T-S7-6 pages 20 at a time", async () => {
    for (let i = 0; i < 22; i++)
      claim({
        id: `bulk-${i}`,
        claimNumber: `CS-2026-0002${String(i).padStart(2, "0")}`,
        status: "Submitted",
        submittedAt: daysAgo(1),
      });
    renderApp("/assessor");
    expect(await screen.findByText("Showing 1–20 of 25")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Showing 21–25 of 25")).toBeInTheDocument();
  });

  it("T-S7-7 a server error shows the PRD message", async () => {
    server.use(http.get(`${API}/assessor/claims`, () => HttpResponse.json({}, { status: 500 })));
    renderApp("/assessor");
    expect(
      await screen.findByText("Something went wrong on our side. Please try again."),
    ).toBeInTheDocument();
  });

  it("each claim number links to its review screen", async () => {
    renderApp("/assessor");
    await rows();
    expect(screen.getByRole("link", { name: "CS-2026-000124" })).toHaveAttribute(
      "href",
      "/assessor/claims/q2",
    );
  });
});

describe("S8 Claim review (US14 to US16, US18)", () => {
  function tvClaim(overrides: Partial<FakeClaim> = {}) {
    const invoice = confirmedDocument("Invoice", 1_299_900);
    invoice.originalFileName = "tv-invoice.pdf";
    invoice.extraction!.fields = invoice.extraction!.fields.map((f) =>
      f.name === "totalAmount"
        ? {
            ...f,
            suggestedValue: 1_209_900,
            confirmedValue: 1_299_900,
            confidence: 0.62,
            lowConfidence: true,
            changedByPolicyholder: true,
          }
        : f,
    );
    const photo = {
      ...confirmedDocument("Photo"),
      id: "photo-1",
      originalFileName: "tv-damage.png",
      mimeType: "image/png",
      extraction: { status: "Skipped", analysedAt: null, fields: [] },
    };
    return claim({
      id: "tv",
      claimNumber: "CS-2026-000117",
      status: "InReview",
      assignedAssessor: JOHAN,
      policyId: "pol-contents",
      claimType: "HouseholdContents",
      claimedAmountCents: 1_299_900,
      flags: ["LowConfidence", "ChangedByPolicyholder"],
      documents: [invoice, photo],
      events: [
        {
          id: "e1",
          action: "ReviewStarted",
          fromStatus: "Submitted",
          toStatus: "InReview",
          comment: null,
          actor: { name: "Johan van Wyk", role: "Assessor" },
          createdAt: "2026-11-21T06:30:00Z",
        },
      ],
      ...overrides,
    });
  }

  it("T-S8-1 shows who, which policy, the assessor, flags and the main action", async () => {
    tvClaim();
    renderApp("/assessor/claims/tv");
    expect(await screen.findByRole("heading", { name: "CS-2026-000117" })).toBeInTheDocument();
    expect(screen.getByText("Policyholder: Lerato Mokoena")).toBeInTheDocument();
    expect(screen.getByText("Policy: HHC-200871 (Household contents)")).toBeInTheDocument();
    expect(screen.getByText("Assigned to: Johan van Wyk")).toBeInTheDocument();
    expect(screen.getAllByText("Changed by policyholder").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Make a decision" })).toBeInTheDocument();
  });

  it("T-S8-2 the comparison table puts the AI's value next to the policyholder's (BR10)", async () => {
    tvClaim();
    renderApp("/assessor/claims/tv");
    const table = await screen.findByRole("table", { name: "Extracted data from tv-invoice.pdf" });
    const total = within(table).getByRole("row", { name: /Total amount/ });
    expect(total).toHaveTextContent("R 12 099,00");
    expect(total).toHaveTextContent("R 12 999,00");
    expect(total).toHaveTextContent("Low");
    expect(within(total).getByText("Changed by policyholder")).toBeInTheDocument();
  });

  it("T-S8-3 the policy card shows cover, sum insured and the applicable excess", async () => {
    tvClaim();
    renderApp("/assessor/claims/tv");
    expect(await screen.findByText("Sum insured: R 150 000,00")).toBeInTheDocument();
    expect(screen.getByText("Excess: R 2 500,00")).toBeInTheDocument();
  });

  it("T-S8-4 the document viewer shows each document in turn through a short-lived link", async () => {
    tvClaim();
    renderApp("/assessor/claims/tv");
    expect(await screen.findByTitle("tv-invoice.pdf")).toHaveAttribute(
      "src",
      "http://localhost:3001/api/files/fake-signed-link",
    );
    await userEvent.click(screen.getByRole("tab", { name: /tv-damage.png/ }));
    expect(await screen.findByRole("img", { name: "tv-damage.png" })).toBeInTheDocument();
  });

  it("T-S8-5 a Submitted claim offers 'Start review', which assigns it to me", async () => {
    tvClaim({ status: "Submitted", assignedAssessor: null });
    renderApp("/assessor/claims/tv");
    await userEvent.click(await screen.findByRole("button", { name: "Start review" }));
    expect(await screen.findByRole("button", { name: "Make a decision" })).toBeInTheDocument();
    expect(screen.getByText("Assigned to: Johan van Wyk")).toBeInTheDocument();
  });

  it("T-EDGE-2 when another assessor got there first, it says so (E2)", async () => {
    tvClaim({ status: "Submitted", assignedAssessor: null });
    fake.race.next = true;
    renderApp("/assessor/claims/tv");
    await userEvent.click(await screen.findByRole("button", { name: "Start review" }));
    expect(
      await screen.findByText("Another assessor has just started this review."),
    ).toBeInTheDocument();
    expect(await screen.findByText("Assigned to: Naledi Khumalo")).toBeInTheDocument();
  });

  it("T-S8-6 another assessor's review can be taken over (BR20)", async () => {
    tvClaim({ assignedAssessor: NALEDI });
    renderApp("/assessor/claims/tv");
    expect(await screen.findByText("Assigned to: Naledi Khumalo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Make a decision" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Take over review" }));
    expect(await screen.findByText("Assigned to: Johan van Wyk")).toBeInTheDocument();
  });

  it("T-S8-7 a decided claim is read-only and shows the outcome", async () => {
    tvClaim({
      status: "Approved",
      decision: {
        outcome: "Approve",
        reason: null,
        comment: "Covered. Approved in full.",
        approvedAmountCents: 1_299_900,
        amountPayableCents: 1_049_900,
        decidedAt: "2026-11-25T10:00:00Z",
      },
    });
    renderApp("/assessor/claims/tv");
    expect(
      await screen.findByText(
        "Approved amount R 12 999,00 · Excess R 2 500,00 · Amount payable R 10 499,00",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Make a decision|Start review|Take over/ }),
    ).toBeNull();
  });

  it("T-US18-1 the full audit trail is shown", async () => {
    tvClaim();
    renderApp("/assessor/claims/tv");
    const trail = await screen.findByRole("list", { name: "Audit trail" });
    expect(within(trail).getByText(/In review · Johan van Wyk \(Assessor\)/)).toBeInTheDocument();
  });

  it("a missing claim says 'We couldn't find that claim.'", async () => {
    renderApp("/assessor/claims/nope");
    expect(await screen.findByText("We couldn't find that claim.")).toBeInTheDocument();
  });
});

describe("M4 Make a decision (BR6, BR7)", () => {
  async function openDecision(overrides: Partial<FakeClaim> = {}) {
    claim({
      id: "d1",
      claimNumber: "CS-2026-000124",
      status: "InReview",
      assignedAssessor: JOHAN,
      ...overrides,
    });
    renderApp("/assessor/claims/d1");
    await userEvent.click(await screen.findByRole("button", { name: "Make a decision" }));
    return screen.findByRole("dialog", { name: "Make a decision · CS-2026-000124" });
  }

  it("T-M4-1 approving shows the glass excess and the amount payable as you type", async () => {
    const dialog = await openDecision();
    expect(
      within(dialog).getByText("Decisions can't be changed after you confirm."),
    ).toBeInTheDocument();
    await userEvent.type(within(dialog).getByLabelText("Approved amount (R)"), "4 850");
    expect(within(dialog).getByText("Excess: R 1 000,00")).toBeInTheDocument();
    expect(within(dialog).getByText("Amount payable: R 3 850,00")).toBeInTheDocument();
    await userEvent.type(
      within(dialog).getByLabelText("Comment for the policyholder"),
      "Quote is fair. Approved.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Confirm decision" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(
      await screen.findByText(
        "Approved amount R 4 850,00 · Excess R 1 000,00 · Amount payable R 3 850,00",
      ),
    ).toBeInTheDocument();
  });

  it("T-M4-2 an approved amount at or below the excess warns that nothing is payable (BR7)", async () => {
    const dialog = await openDecision();
    await userEvent.type(within(dialog).getByLabelText("Approved amount (R)"), "800");
    expect(
      within(dialog).getByText(
        "The approved amount is not more than the excess. Nothing will be payable.",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("Amount payable: R 0,00")).toBeInTheDocument();
  });

  it("T-M4-3 rejecting needs a reason and a comment of 10+ characters", async () => {
    const dialog = await openDecision();
    await userEvent.click(within(dialog).getByRole("radio", { name: "Reject" }));
    await userEvent.type(within(dialog).getByLabelText("Comment for the policyholder"), "No.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Confirm decision" }));
    expect(within(dialog).getByText("Please choose a reason.")).toBeInTheDocument();
    expect(within(dialog).getByText("Please write at least 10 characters.")).toBeInTheDocument();
    await userEvent.selectOptions(
      within(dialog).getByLabelText("Reason"),
      "IncidentOutsideCoverPeriod",
    );
    await userEvent.type(
      within(dialog).getByLabelText("Comment for the policyholder"),
      " It happened before your cover started.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Confirm decision" }));
    expect(await screen.findByText("Rejected")).toBeInTheDocument();
  });

  it("T-M4-4 asking for more information moves the claim to More info needed", async () => {
    const dialog = await openDecision();
    await userEvent.click(within(dialog).getByRole("radio", { name: "Request more info" }));
    await userEvent.type(
      within(dialog).getByLabelText("What do you need from the policyholder?"),
      "Please upload a clear photo of the whole windscreen.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Confirm decision" }));
    expect(await screen.findByText("More info needed")).toBeInTheDocument();
  });

  it("T-M4-5 approving needs an amount", async () => {
    const dialog = await openDecision();
    await userEvent.type(
      within(dialog).getByLabelText("Comment for the policyholder"),
      "Approved in full.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Confirm decision" }));
    expect(within(dialog).getByText("Please enter an amount like 4 850,00.")).toBeInTheDocument();
  });
});
