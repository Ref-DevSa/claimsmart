import { useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { homeFor, useAuth } from "../../auth/AuthProvider";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { PhoneIcon, SparkleIcon, UserCheckIcon } from "../../components/icons";
import { Skeleton } from "../../components/Skeleton";
import { StatusChip } from "../../components/StatusChip";

// S1 (PRD 8.2): explain ClaimSmart in one look and let people sign in. In this
// development build, "sign in" uses the fictional demo accounts (no password);
// in Azure it goes to Microsoft Entra External ID (B11).

const DEMO_ACCOUNTS = [
  { email: "lerato.demo@example.com", name: "Lerato Mokoena", role: "Policyholder" },
  { email: "sipho.demo@example.com", name: "Sipho Ndlovu", role: "Policyholder" },
  { email: "johan.assessor@example.com", name: "Johan van Wyk", role: "Assessor" },
  { email: "naledi.assessor@example.com", name: "Naledi Khumalo", role: "Assessor" },
] as const;

const POINTS = [
  { text: "Submit a claim from your phone in minutes", Icon: PhoneIcon, tone: "text-action" },
  { text: "AI reads your invoice so you don't retype it", Icon: SparkleIcon, tone: "text-ai" },
  { text: "A real assessor reviews every claim", Icon: UserCheckIcon, tone: "text-action" },
];

export function Landing() {
  const { state, signInAsDemo } = useAuth();
  const navigate = useNavigate();
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const demoRef = useRef<HTMLElement>(null);

  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <Skeleton lines={4} label="Loading" />
      </div>
    );
  }
  if (state.status === "signedIn") return <Navigate to={homeFor(state.user.role)} replace />;

  async function signIn(email: string) {
    setError(null);
    setBusyEmail(email);
    try {
      const user = await signInAsDemo(email);
      navigate(homeFor(user.role), { replace: true });
    } catch {
      setError("We couldn't sign you in. Please try again.");
      setBusyEmail(null);
    }
  }

  const goToDemo = () => {
    demoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    demoRef.current?.querySelector("button")?.focus();
  };

  return (
    <div>
      <section className="bg-gradient-to-b from-brand/10 to-bg">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-center md:py-20">
          <div className="flex flex-col gap-6">
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-brand sm:text-5xl">
              Claims made simple. Decisions made by people.
            </h1>
            <p className="text-lg text-muted">
              Submit motor and household claims from your phone. A real assessor reviews every
              claim.
            </p>
            <ul className="flex flex-col gap-3">
              {POINTS.map(({ text, Icon, tone }) => (
                <li key={text} className="flex items-center gap-3 text-base">
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-surface ${tone}`}
                  >
                    <Icon size={20} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
            {error && (
              <p role="alert" className="rounded-control bg-danger-bg px-4 py-3 text-danger">
                {error}
              </p>
            )}
            <div>
              <Button onClick={goToDemo} className="w-full sm:w-auto sm:px-10">
                Sign in
              </Button>
            </div>
          </div>

          <div aria-hidden="true" className="hidden md:block">
            <Card className="flex flex-col gap-3 p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold">CS-2026-000117</span>
                <StatusChip status="InReview" />
              </div>
              <p className="text-muted">Contents loss or damage · 02 Nov 2026</p>
              <div className="rounded-control bg-ai-bg px-3 py-2 text-sm font-semibold text-ai">
                Suggested by AI. Please check
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-muted">Claimed amount</span>
                <span className="text-lg font-bold tabular-nums">R 12 999,00</span>
              </div>
            </Card>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-8">
        <section ref={demoRef} aria-labelledby="demo-title" className="scroll-mt-6">
          <Card className="flex flex-col gap-4 p-6">
            <div>
              <h2 id="demo-title" className="text-xl font-semibold">
                Try the demo
              </h2>
              <p className="text-muted">
                Choose a fictional person. No password is needed in this development demo.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((account) => (
                <li key={account.email}>
                  <button
                    type="button"
                    onClick={() => signIn(account.email)}
                    disabled={busyEmail !== null}
                    className="flex w-full min-h-16 items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 text-left hover:border-action disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex flex-col">
                      <span className="font-semibold">
                        {busyEmail === account.email ? "Signing in…" : `Sign in as ${account.name}`}
                      </span>
                      <span className="text-sm text-muted">
                        {account.role} · {account.email}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-action">
                      →
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <div className="grid gap-8 md:grid-cols-2">
          <section id="how-we-use-ai" aria-labelledby="ai-title" className="flex flex-col gap-3">
            <h2 id="ai-title" className="text-xl font-semibold">
              How we use AI
            </h2>
            <p>
              AI reads your invoice or quote and <strong>suggests</strong> the supplier, date,
              amount and description. You confirm or correct every detail, and only an assessor
              decides your claim.
            </p>
            <h3 className="font-semibold">What the AI can get wrong</h3>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              <li>It can misread handwritten, blurry or unusual invoices.</li>
              <li>
                It may confuse the total with a subtotal, or VAT-exclusive with VAT-inclusive
                amounts.
              </li>
              <li>It does not check whether a document is genuine.</li>
            </ul>
          </section>
          <section id="privacy" aria-labelledby="privacy-title" className="flex flex-col gap-3">
            <h2 id="privacy-title" className="text-xl font-semibold">
              Privacy
            </h2>
            <p>
              This demo uses fictional people and documents only. ClaimSmart is designed as if it
              handled real personal information under POPIA: it asks for the minimum, uses it only
              for your claim, and only you and the assessor can see it.
            </p>
          </section>
        </div>
      </div>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-6 px-4 py-6 text-sm sm:px-8">
          <a href="#how-we-use-ai" className="text-action underline-offset-4 hover:underline">
            How we use AI
          </a>
          <a href="#privacy" className="text-action underline-offset-4 hover:underline">
            Privacy
          </a>
        </div>
      </footer>
    </div>
  );
}
