import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AmountDisplay } from "../../src/components/AmountDisplay";
import { Button } from "../../src/components/Button";
import { Card } from "../../src/components/Card";
import { Checkbox } from "../../src/components/Checkbox";
import { EmptyState } from "../../src/components/EmptyState";
import { ErrorState } from "../../src/components/ErrorState";
import { FictionalBanner } from "../../src/components/FictionalBanner";
import { FlagChip } from "../../src/components/FlagChip";
import { Logo } from "../../src/components/Logo";
import { Modal } from "../../src/components/Modal";
import { OfflineBanner } from "../../src/components/OfflineBanner";
import { RadioCard } from "../../src/components/RadioCard";
import { Select } from "../../src/components/Select";
import { Skeleton } from "../../src/components/Skeleton";
import { StatusChip } from "../../src/components/StatusChip";
import { StepIndicator } from "../../src/components/StepIndicator";
import { TextArea } from "../../src/components/TextArea";
import { TextField } from "../../src/components/TextField";
import { Toast } from "../../src/components/Toast";

afterEach(() => vi.useRealTimers());

describe("T-C Button", () => {
  it.each(["primary", "secondary", "danger", "link"] as const)(
    "renders the %s variant as a real button",
    (variant) => {
      render(<Button variant={variant}>Submit claim</Button>);
      expect(screen.getByRole("button", { name: "Submit claim" })).toBeInTheDocument();
    },
  );

  it("while loading shows the loading label and can't be clicked", async () => {
    const onClick = vi.fn();
    render(
      <Button loading loadingLabel="Submitting…" onClick={onClick}>
        Submit claim
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Submitting…" });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("is at least 48 px tall (44 px touch target, PRD 9.2)", () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole("button").className).toMatch(/\bh-12\b/);
  });
});

describe("T-C TextField and TextArea", () => {
  it("has a visible label above and helper text below, linked for screen readers", () => {
    render(<TextField label="Where did it happen?" helper="Suburb or town" />);
    const input = screen.getByLabelText("Where did it happen?");
    expect(input).toHaveAccessibleDescription("Suburb or town");
  });

  it("shows an error with the message, marks the field invalid and keeps the typed text", async () => {
    render(<TextField label="Place" error="This field is required." defaultValue="Rand" />);
    const input = screen.getByLabelText("Place");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("This field is required.");
    expect(input).toHaveValue("Rand");
  });

  it("the textarea counts characters out of 2 000", async () => {
    render(<TextArea label="What happened?" maxLength={2000} />);
    expect(screen.getByText("0 / 2 000")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("What happened?"), "Crack");
    expect(screen.getByText("5 / 2 000")).toBeInTheDocument();
  });
});

describe("T-C Select, Checkbox and RadioCard", () => {
  it("select has a label and its options", () => {
    render(
      <Select
        label="Document type"
        options={[
          { value: "Quote", label: "Quote" },
          { value: "Invoice", label: "Invoice" },
        ]}
      />,
    );
    expect(screen.getByLabelText("Document type")).toHaveDisplayValue("Quote");
  });

  it("checkbox starts unticked and ticks by clicking its label", async () => {
    render(<Checkbox label="I confirm the information I've given is true and complete." />);
    const box = screen.getByRole("checkbox", { name: /I confirm/ });
    expect(box).not.toBeChecked();
    await userEvent.click(screen.getByText(/I confirm/));
    expect(box).toBeChecked();
  });

  it("radio cards are real radio buttons; a disabled one explains why", async () => {
    render(
      <fieldset>
        <RadioCard name="policy" value="a" label="Motor · MOT-100234" />
        <RadioCard
          name="policy"
          value="b"
          label="Motor · MOT-100990"
          disabled
          note="This policy is not active"
        />
      </fieldset>,
    );
    await userEvent.click(screen.getByText("Motor · MOT-100234"));
    expect(screen.getByRole("radio", { name: /MOT-100234/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /MOT-100990/ })).toBeDisabled();
    expect(screen.getByText("This policy is not active")).toBeInTheDocument();
  });
});

describe("T-C StatusChip and FlagChip: colour, icon and word (PRD 9.1)", () => {
  it.each([
    ["Draft", "Draft"],
    ["Submitted", "Submitted"],
    ["InReview", "In review"],
    ["MoreInfoNeeded", "More info needed"],
    ["Approved", "Approved"],
    ["Rejected", "Rejected"],
    ["Withdrawn", "Withdrawn"],
  ] as const)('%s shows the word "%s" and an icon', (status, word) => {
    const { container } = render(<StatusChip status={status} />);
    expect(screen.getByText(word)).toBeInTheDocument();
    expect(container.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });

  it.each([
    ["LateNotification", "Late notification"],
    ["PossibleDuplicate", "Possible duplicate"],
    ["LowConfidence", "Low confidence"],
    ["ChangedByPolicyholder", "Changed by policyholder"],
  ] as const)('flag %s reads "%s"', (flag, words) => {
    render(<FlagChip flag={flag} />);
    expect(screen.getByText(words)).toBeInTheDocument();
  });
});

describe("T-SETUP-6 components render in the test browser (jsdom)", () => {
  it("shows the app name", () => {
    render(<Logo />);
    expect(screen.getByText("ClaimSmart")).toBeInTheDocument();
  });
});

describe("T-C layout pieces", () => {
  it("card, step indicator, logo and amount", () => {
    render(
      <Card>
        <Logo />
        <StepIndicator current={1} steps={["What happened", "Documents", "Review"]} />
        <AmountDisplay cents={1_234_567} />
      </Card>,
    );
    expect(screen.getByText("ClaimSmart")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 3: What happened")).toBeInTheDocument();
    expect(screen.getByText("R 12 345,67")).toBeInTheDocument();
  });

  it("T-BR18 the fictional-data banner says the PRD words", () => {
    render(<FictionalBanner />);
    expect(
      screen.getByText("Demo app: all people, policies and claims are fictional."),
    ).toBeInTheDocument();
  });
});

describe("T-C states: loading, empty, error, offline", () => {
  it("skeleton blocks are hidden from screen readers and the area says it is busy", () => {
    render(<Skeleton lines={3} label="Loading your claims" />);
    expect(screen.getByRole("status", { name: "Loading your claims" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("empty state shows its message and optional button", async () => {
    const onAction = vi.fn();
    render(
      <EmptyState
        message="You haven't made any claims yet."
        actionLabel="Start a claim"
        onAction={onAction}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Start a claim" }));
    expect(onAction).toHaveBeenCalled();
  });

  it("error state uses the PRD message and 'Try again' calls retry", async () => {
    const retry = vi.fn();
    render(<ErrorState onRetry={retry} />);
    expect(
      screen.getByText("Something went wrong on our side. Please try again."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
  });

  it("the offline banner appears when the connection drops and goes when it comes back", () => {
    render(<OfflineBanner />);
    expect(screen.queryByText(/You're offline/)).toBeNull();
    act(() => {
      Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
      window.dispatchEvent(new Event("offline"));
    });
    expect(
      screen.getByText("You're offline. Changes will be saved when you reconnect."),
    ).toBeInTheDocument();
    act(() => {
      Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.queryByText(/You're offline/)).toBeNull();
  });
});

describe("T-C Modal and Toast", () => {
  it("modal is a labelled dialog that closes with Escape", async () => {
    const onClose = vi.fn();
    render(
      <Modal title="Withdraw claim CS-2026-000123?" onClose={onClose}>
        <p>You won't be able to undo this.</p>
      </Modal>,
    );
    expect(screen.getByRole("dialog", { name: "Withdraw claim CS-2026-000123?" })).toHaveAttribute(
      "aria-modal",
      "true",
    );
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });

  it("toast is announced and disappears after 3 seconds", () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<Toast message="Your claim has been submitted." onDone={onDone} />);
    expect(screen.getByRole("status")).toHaveTextContent("Your claim has been submitted.");
    act(() => vi.advanceTimersByTime(3000));
    expect(onDone).toHaveBeenCalled();
  });
});
