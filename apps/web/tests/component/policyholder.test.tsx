import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { claimsApi } from "../../src/api/claims";
import { confirmedDocument, createFakeClaimsApi } from "../helpers/fakeClaimsApi";
import { renderApp } from "../helpers/renderApp";
import { API, server, signInAs, useFakeApi } from "../helpers/server";

useFakeApi();

let fake: ReturnType<typeof createFakeClaimsApi>;
beforeEach(() => {
  fake = createFakeClaimsApi();
  server.use(...fake.handlers);
  signInAs("Policyholder");
  // Vitest's jsdom can't send multipart (file) bodies ("cannot read the bytes of a
  // jsdom Blob"), so uploads go straight to the fake store here. The real multipart
  // upload is covered by the API tests and the browser smoke test.
  vi.spyOn(claimsApi, "upload").mockImplementation(async (id, f, docType) => {
    if (!fake.claims.has(id)) throw new Error("no claim");
    return fake.upload(id, f, docType) as never;
  });
});

const file = (name: string, type: string, bytes = 200) =>
  new File([new Uint8Array(bytes)], name, { type });

describe("S2 My policies and claims (US3)", () => {
  it("T-S2-1 shows my policies with their excesses, and my claims newest first with status words", async () => {
    fake.addClaim({
      id: "c098",
      claimNumber: "CS-2026-000098",
      status: "Approved",
      incident: {
        date: "2026-09-10",
        time: null,
        place: "Midrand",
        description: "x",
        sapsCaseNumber: null,
      },
      claimedAmountCents: 320_000,
    });
    fake.addClaim({
      id: "c123",
      claimNumber: "CS-2026-000123",
      status: "MoreInfoNeeded",
      incident: {
        date: "2026-11-18",
        time: null,
        place: "Randburg",
        description: "x",
        sapsCaseNumber: null,
      },
      claimedAmountCents: 485_000,
    });
    renderApp("/policyholder");
    expect(await screen.findByRole("heading", { name: "Hello, Lerato" })).toBeInTheDocument();
    const policies = await screen.findByRole("region", { name: "My policies" });
    expect(within(policies).getByText("Motor · MOT-100234")).toBeInTheDocument();
    expect(
      within(policies).getByText("Excess: R 5 000,00 · Glass excess: R 1 000,00"),
    ).toBeInTheDocument();
    const claims = within(screen.getByRole("region", { name: "My claims" })).getAllByRole(
      "listitem",
    );
    expect(claims[0]).toHaveTextContent("CS-2026-000123");
    expect(claims[0]).toHaveTextContent("Windscreen · 18 Nov 2026 · R 4 850,00");
    expect(claims[0]).toHaveTextContent("More info needed");
    expect(within(claims[0]!).getByText("Action needed")).toBeInTheDocument();
    expect(claims[1]).toHaveTextContent("Approved");
  });

  it("T-S2-2 a Draft shows 'Draft' and links to continue it", async () => {
    fake.addClaim({ id: "draft-1", claimType: "MotorAccident" });
    renderApp("/policyholder");
    const link = await screen.findByRole("link", { name: /Draft.*Accident.*Continue/ });
    expect(link).toHaveAttribute("href", "/claims/draft-1/edit/incident");
  });

  it("T-S2-3 with no claims it says so and offers to start one", async () => {
    renderApp("/policyholder");
    expect(await screen.findByText("You haven't made any claims yet.")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Start a claim" }).length).toBeGreaterThan(0);
  });

  it("T-S2-4 with no active policy it says to contact the insurer and hides 'Start a claim'", async () => {
    server.use(
      http.get(`${API}/policies`, () =>
        HttpResponse.json(fake.policies.filter((p) => p.status !== "Active")),
      ),
    );
    renderApp("/policyholder");
    expect(
      await screen.findByText("You don't have any active policies. Please contact your insurer."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Start a claim" })).toBeNull();
  });

  it("T-S2-5 a server error shows the PRD message with 'Try again'", async () => {
    server.use(http.get(`${API}/claims`, () => HttpResponse.json({}, { status: 500 })));
    renderApp("/policyholder");
    expect(
      await screen.findByText("Something went wrong on our side. Please try again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("S3 New claim: what happened (US4, US5)", () => {
  it("T-S3-1 only active policies can be chosen, and claim types follow the policy (BR1)", async () => {
    renderApp("/claims/new");
    const lapsed = await screen.findByRole("radio", { name: /MOT-100990/ });
    expect(lapsed).toBeDisabled();
    expect(screen.getByText("This policy is not active")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: /MOT-100234/ }));
    expect(
      screen.getAllByRole("radio", { name: /Accident|Theft or hijacking|Windscreen/ }),
    ).toHaveLength(3);
    await userEvent.click(screen.getByRole("radio", { name: /HHC-200871/ }));
    expect(screen.getByRole("radio", { name: "Building damage" })).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Windscreen" })).toBeNull();
  });

  it("T-S3-2 missing details are listed at the top and under each field", async () => {
    renderApp("/claims/new");
    await userEvent.click(await screen.findByRole("radio", { name: /MOT-100234/ }));
    await userEvent.click(screen.getByRole("radio", { name: "Windscreen" }));
    await userEvent.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(await screen.findByText("Please fix 3 things before you continue")).toBeInTheDocument();
    expect(screen.getAllByText("This field is required.")).toHaveLength(3);
  });

  it("T-S3-3 theft or hijacking asks for the SAPS case number", async () => {
    renderApp("/claims/new");
    await userEvent.click(await screen.findByRole("radio", { name: /MOT-100234/ }));
    await userEvent.click(screen.getByRole("radio", { name: "Theft or hijacking" }));
    expect(screen.getByLabelText("SAPS case number")).toBeInTheDocument();
    expect(screen.getByText("The reference the police gave you")).toBeInTheDocument();
  });

  async function fillIncident(date: string) {
    await userEvent.click(await screen.findByRole("radio", { name: /MOT-100234/ }));
    await userEvent.click(screen.getByRole("radio", { name: "Windscreen" }));
    await userEvent.type(screen.getByLabelText("When did it happen?"), date);
    await userEvent.type(screen.getByLabelText("Where did it happen?"), "Randburg");
    await userEvent.type(
      screen.getByLabelText("What happened?"),
      "A stone hit my windscreen on the N1.",
    );
  }

  it("T-S3-4 saving creates the Draft and goes to step 2", async () => {
    renderApp("/claims/new");
    await fillIncident("2026-11-30");
    await userEvent.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(await screen.findByText("Step 2 of 3: Documents")).toBeInTheDocument();
    expect(fake.claims.get("new-claim")!.incident.place).toBe("Randburg");
  });

  it("T-S3-5 a date the API refuses is shown under the date field", async () => {
    renderApp("/claims/new");
    await fillIncident("2099-01-01");
    await userEvent.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(
      await screen.findByText("The incident date can't be in the future."),
    ).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 3: What happened")).toBeInTheDocument();
  });

  it("T-S3-6 a late report shows the BR2 notice, then lets me continue", async () => {
    renderApp("/claims/new");
    await fillIncident("2026-01-15");
    await userEvent.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(
      await screen.findByText(/You are reporting this more than 30 days after it happened\./),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(await screen.findByText("Step 2 of 3: Documents")).toBeInTheDocument();
  });

  it("T-S3-7 'Save draft and exit' saves and returns to my claims", async () => {
    renderApp("/claims/new");
    await fillIncident("2026-11-30");
    await userEvent.click(screen.getByRole("button", { name: "Save draft and exit" }));
    expect(await screen.findByRole("heading", { name: "Hello, Lerato" })).toBeInTheDocument();
  });
});

describe("S4 Documents and AI extraction (US6 to US8)", () => {
  beforeEach(() => {
    fake.addClaim({
      id: "d1",
      incident: {
        date: "2026-11-18",
        time: null,
        place: "Randburg",
        description: "Crack",
        sapsCaseNumber: null,
      },
    });
  });

  async function uploadQuote(name = "glass-quote.pdf") {
    renderApp("/claims/d1/edit/documents");
    await screen.findByText("Step 2 of 3: Documents");
    await userEvent.selectOptions(screen.getByLabelText("Document type"), "Quote");
    await userEvent.upload(screen.getByLabelText("Add document"), file(name, "application/pdf"));
  }

  it("T-S4-1 lists the documents this claim type needs, ticking them off", async () => {
    renderApp("/claims/d1/edit/documents");
    const needed = await screen.findByRole("region", { name: "Documents needed for this claim" });
    expect(within(needed).getByText("A quote or invoice")).toBeInTheDocument();
    expect(within(needed).getByText("Not added yet")).toBeInTheDocument();
  });

  it("T-S4-2 an uploaded quote is read, and the AI's suggestions are shown in purple for checking", async () => {
    await uploadQuote();
    expect(await screen.findByText("Details from your quote")).toBeInTheDocument();
    expect(screen.getAllByText("Suggested by AI. Please check").length).toBeGreaterThan(0);
    expect(screen.getByText("Demo Glass Fitment (Pty) Ltd")).toBeInTheDocument();
    expect(screen.getByText("R 4 850,00")).toBeInTheDocument();
    expect(screen.getByText("Low confidence. Please check carefully")).toBeInTheDocument();
  });

  it("T-S4-3 'Continue to review' stays off until every detail is confirmed (BR9)", async () => {
    await uploadQuote();
    await screen.findByText("Details from your quote");
    expect(screen.getByRole("button", { name: "Continue to review" })).toBeDisabled();
    expect(
      screen.getByText("Please confirm or correct every suggested detail before you continue."),
    ).toBeInTheDocument();
    for (const button of screen.getAllByRole("button", { name: /^Confirm / }))
      await userEvent.click(button);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Continue to review" })).toBeEnabled(),
    );
    expect(screen.getAllByText("Confirmed")).toHaveLength(4);
  });

  it("T-S4-4 correcting a suggestion keeps the person's value", async () => {
    await uploadQuote();
    await screen.findByText("Details from your quote");
    await userEvent.click(screen.getByRole("button", { name: "Edit Total amount (R)" }));
    const input = screen.getByLabelText("Total amount (R)");
    await userEvent.clear(input);
    await userEvent.type(input, "4 900");
    await userEvent.click(screen.getByRole("button", { name: "Save Total amount (R)" }));
    await waitFor(() =>
      expect(
        fake.claims
          .get("d1")!
          .documents[0]!.extraction!.fields.find((f) => f.name === "totalAmount")!.confirmedValue,
      ).toBe(490_000),
    );
    expect(await screen.findByText("R 4 900,00")).toBeInTheDocument();
  });

  it("T-S4-5 a document the AI can't read asks the person to type the details (BR17)", async () => {
    await uploadQuote("unreadable-scan.pdf");
    expect(
      await screen.findByText(
        "We couldn't read this document automatically. Please type the details yourself.",
      ),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Supplier"), "Demo Glass Fitment (Pty) Ltd");
    await userEvent.type(screen.getByLabelText("Document date"), "2026-11-19");
    await userEvent.type(screen.getByLabelText("Total amount (R)"), "4 850");
    await userEvent.type(screen.getByLabelText("Description"), "Replace windscreen");
    await userEvent.click(screen.getByRole("button", { name: "Save details" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Continue to review" })).toBeEnabled(),
    );
  });

  it("T-S4-6 a failed read can be tried again", async () => {
    await uploadQuote("unreadable-scan.pdf");
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Details from your quote")).toBeInTheDocument();
  });

  it("T-S4-7 the wrong file type and a file over 10 MB are refused with the PRD messages", async () => {
    renderApp("/claims/d1/edit/documents");
    await screen.findByText("Step 2 of 3: Documents");
    await userEvent.upload(screen.getByLabelText("Add document"), file("notes.txt", "text/plain"), {
      applyAccept: false,
    });
    expect(
      await screen.findByText("This file type isn't allowed. Please upload a PDF, JPG or PNG."),
    ).toBeInTheDocument();
    await userEvent.upload(
      screen.getByLabelText("Add document"),
      file("big.pdf", "application/pdf", 10 * 1024 * 1024 + 1),
    );
    expect(
      await screen.findByText("This file is bigger than 10 MB. Please upload a smaller file."),
    ).toBeInTheDocument();
  });

  it("T-S4-8 a photo is added without AI reading", async () => {
    renderApp("/claims/d1/edit/documents");
    await screen.findByText("Step 2 of 3: Documents");
    await userEvent.selectOptions(screen.getByLabelText("Document type"), "Photo");
    await userEvent.upload(screen.getByLabelText("Add document"), file("crack.jpg", "image/jpeg"));
    expect(await screen.findByText("crack.jpg")).toBeInTheDocument();
    expect(screen.queryByText("Details from your quote")).toBeNull();
  });

  it("T-S4-9 at 10 documents, adding more is switched off", async () => {
    fake.claims.get("d1")!.documents = Array.from({ length: 10 }, () => confirmedDocument("Photo"));
    renderApp("/claims/d1/edit/documents");
    expect(await screen.findByText("You can add up to 10 documents.")).toBeInTheDocument();
    expect(screen.getByLabelText("Add document")).toBeDisabled();
  });
});

describe("S5 Review and submit (US9)", () => {
  it("T-S5-1 shows everything, with the glass excess for a windscreen claim", async () => {
    fake.addClaim({
      id: "r1",
      incident: {
        date: "2026-11-18",
        time: null,
        place: "Randburg",
        description: "Crack",
        sapsCaseNumber: null,
      },
      claimedAmountCents: 485_000,
      documents: [confirmedDocument()],
    });
    renderApp("/claims/r1/edit/review");
    expect(await screen.findByText("Step 3 of 3: Review")).toBeInTheDocument();
    expect(screen.getByText(/Motor · MOT-100234 · 2019 Volkswagen Polo/)).toBeInTheDocument();
    expect(screen.getByText("Windscreen · 18 Nov 2026 · Randburg")).toBeInTheDocument();
    expect(screen.getByText("Claimed amount: R 4 850,00")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Your glass excess: R 1 000,00. This is the amount you pay yourself for windscreen claims.",
      ),
    ).toBeInTheDocument();
  });

  it("T-S5-2 missing documents are listed and submit is off", async () => {
    fake.addClaim({
      id: "r2",
      claimType: "MotorAccident",
      incident: {
        date: "2026-11-18",
        time: null,
        place: "Randburg",
        description: "Bump",
        sapsCaseNumber: null,
      },
      claimedAmountCents: 485_000,
      documents: [confirmedDocument()],
    });
    renderApp("/claims/r2/edit/review");
    expect(
      await screen.findByText("Before you can submit, please add: a photo of the damage."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit claim" })).toBeDisabled();
  });

  it("T-S5-3 the declaration must be ticked, then submitting shows the claim number", async () => {
    fake.addClaim({
      id: "r3",
      incident: {
        date: "2026-11-18",
        time: null,
        place: "Randburg",
        description: "Crack",
        sapsCaseNumber: null,
      },
      claimedAmountCents: 485_000,
      documents: [confirmedDocument()],
    });
    renderApp("/claims/r3/edit/review");
    const submit = await screen.findByRole("button", { name: "Submit claim" });
    expect(submit).toBeDisabled();
    await userEvent.click(
      screen.getByRole("checkbox", {
        name: "I confirm the information I've given is true and complete.",
      }),
    );
    await userEvent.click(submit);
    expect(await screen.findByText("Your claim has been submitted.")).toBeInTheDocument();
    expect(screen.getByText("CS-2026-000125")).toBeInTheDocument();
    expect(screen.getByText("We'll show updates here.")).toBeInTheDocument();
  });

  it("T-NAV-4 a claim that is no longer a Draft opens its details instead of the form", async () => {
    fake.addClaim({ id: "s1", claimNumber: "CS-2026-000124", status: "Submitted" });
    renderApp("/claims/s1/edit/review");
    expect(await screen.findByRole("heading", { name: "CS-2026-000124" })).toBeInTheDocument();
  });
});

describe("S6 Claim details (US10 to US12)", () => {
  const incident = {
    date: "2026-11-18",
    time: null,
    place: "Randburg",
    description: "Crack",
    sapsCaseNumber: null,
  };

  it("T-S6-1 More info needed: the request, a reply, and the claim goes back to In review (US11)", async () => {
    fake.addClaim({
      id: "m1",
      claimNumber: "CS-2026-000123",
      status: "MoreInfoNeeded",
      incident,
      claimedAmountCents: 485_000,
      decision: {
        outcome: "RequestMoreInfo",
        reason: null,
        comment: "Please upload a clear photo of the whole windscreen showing the crack.",
        approvedAmountCents: null,
        amountPayableCents: null,
        decidedAt: "2026-11-22T08:14:00Z",
      },
    });
    renderApp("/claims/m1");
    const panel = await screen.findByRole("region", { name: "Action needed" });
    expect(
      within(panel).getByText(/Please upload a clear photo of the whole windscreen/),
    ).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole("button", { name: "Reply" }));
    const dialog = await screen.findByRole("dialog", { name: "Reply to your assessor" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Send reply" }));
    expect(
      await within(dialog).findByText("Add a comment or a document before sending."),
    ).toBeInTheDocument();
    await userEvent.type(
      within(dialog).getByLabelText("Your reply"),
      "Photo attached as requested.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Send reply" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await screen.findByText("In review")).toBeInTheDocument();
  });

  it("T-S6-2 Approved shows the approved amount, the applicable excess and what is paid", async () => {
    fake.addClaim({
      id: "a1",
      claimNumber: "CS-2026-000098",
      status: "Approved",
      incident,
      claimedAmountCents: 485_000,
      decision: {
        outcome: "Approve",
        reason: null,
        comment: "Quote is fair and the damage is covered.",
        approvedAmountCents: 485_000,
        amountPayableCents: 385_000,
        decidedAt: "2026-11-25T10:00:00Z",
      },
    });
    renderApp("/claims/a1");
    const outcome = await screen.findByRole("region", { name: "Outcome" });
    expect(within(outcome).getByText("Approved amount: R 4 850,00")).toBeInTheDocument();
    expect(within(outcome).getByText("Your glass excess: R 1 000,00")).toBeInTheDocument();
    expect(within(outcome).getByText("Amount payable: R 3 850,00")).toBeInTheDocument();
  });

  it("T-S6-3 Rejected shows the reason in words and the assessor's comment", async () => {
    fake.addClaim({
      id: "x1",
      claimNumber: "CS-2026-000105",
      status: "Rejected",
      incident,
      decision: {
        outcome: "Reject",
        reason: "IncidentOutsideCoverPeriod",
        comment: "The incident was before your cover started.",
        approvedAmountCents: null,
        amountPayableCents: null,
        decidedAt: "2026-11-25T10:00:00Z",
      },
    });
    renderApp("/claims/x1");
    expect(await screen.findByText("Reason: Incident outside cover period")).toBeInTheDocument();
    expect(screen.getByText("The incident was before your cover started.")).toBeInTheDocument();
  });

  it("T-S6-4 Submitted can be withdrawn after confirming (US12, M2)", async () => {
    fake.addClaim({ id: "w1", claimNumber: "CS-2026-000124", status: "Submitted", incident });
    renderApp("/claims/w1");
    expect(await screen.findByText("Submitted: waiting for an assessor")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Withdraw claim" }));
    const dialog = await screen.findByRole("dialog", { name: "Withdraw claim CS-2026-000124?" });
    expect(within(dialog).getByText(/You won't be able to undo this\./)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Withdraw claim" }));
    expect(await screen.findByText("Withdrawn by you")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Withdraw claim" })).toBeNull();
  });

  it("T-S6-5 In review can't be withdrawn", async () => {
    fake.addClaim({ id: "i1", claimNumber: "CS-2026-000117", status: "InReview", incident });
    renderApp("/claims/i1");
    expect(await screen.findByRole("heading", { name: "CS-2026-000117" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Withdraw claim" })).toBeNull();
  });

  it("T-S6-6 the timeline lists what happened, newest first", async () => {
    const claim = fake.addClaim({
      id: "t1",
      claimNumber: "CS-2026-000123",
      status: "InReview",
      incident,
    });
    claim.events = [
      {
        id: "e1",
        action: "Created",
        fromStatus: null,
        toStatus: "Draft",
        comment: null,
        actor: { name: "Lerato Mokoena", role: "Policyholder" },
        createdAt: "2026-11-19T14:48:00Z",
      },
      {
        id: "e2",
        action: "Submitted",
        fromStatus: "Draft",
        toStatus: "Submitted",
        comment: null,
        actor: { name: "Lerato Mokoena", role: "Policyholder" },
        createdAt: "2026-11-19T15:02:00Z",
      },
      {
        id: "e3",
        action: "ReviewStarted",
        fromStatus: "Submitted",
        toStatus: "InReview",
        comment: null,
        actor: { name: "Johan van Wyk", role: "Assessor" },
        createdAt: "2026-11-21T06:30:00Z",
      },
    ];
    renderApp("/claims/t1");
    const items = within(await screen.findByRole("list", { name: "Timeline" })).getAllByRole(
      "listitem",
    );
    expect(items[0]).toHaveTextContent("In review · Johan van Wyk (Assessor) · 21 Nov 2026, 08:30");
    expect(items[2]).toHaveTextContent("Draft created");
  });

  it("T-S6-7 a document opens in a preview (M1) with a short-lived link", async () => {
    fake.addClaim({
      id: "p1",
      claimNumber: "CS-2026-000124",
      status: "Submitted",
      incident,
      documents: [confirmedDocument()],
    });
    renderApp("/claims/p1");
    await userEvent.click(await screen.findByRole("button", { name: "Preview glass-quote.pdf" }));
    const dialog = await screen.findByRole("dialog", { name: "glass-quote.pdf" });
    expect(await within(dialog).findByTitle("glass-quote.pdf")).toHaveAttribute(
      "src",
      "http://localhost:3001/api/files/fake-signed-link",
    );
  });

  it("T-S6-8 someone else's (or a missing) claim says 'We couldn't find that claim.'", async () => {
    renderApp("/claims/nope");
    expect(await screen.findByText("We couldn't find that claim.")).toBeInTheDocument();
  });
});
