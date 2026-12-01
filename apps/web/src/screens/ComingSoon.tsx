import { Card } from "../components/Card";

/**
 * DEVELOPMENT-ONLY placeholder for a screen not built yet (plan B8). Each one is
 * replaced in the milestone it names, and none remain after B10.
 */
export function ComingSoon({
  title,
  milestone,
  greeting,
}: {
  title: string;
  milestone: string;
  greeting?: string;
}) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{greeting ?? title}</h1>
      <Card className="border-dashed text-muted">
        <p>
          <strong className="text-ink">{title}</strong> is built in the next step ({milestone}). The
          API behind it is already working.
        </p>
      </Card>
    </div>
  );
}
