/** "Step 1 of 3: What happened" with a bar per step (S3 to S5). `current` starts at 1. */
export function StepIndicator({ current, steps }: { current: number; steps: string[] }) {
  return (
    <nav aria-label="Claim steps" className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-muted">
        Step {current} of {steps.length}: {steps[current - 1]}
      </p>
      <ol
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((step, i) => (
          <li
            key={step}
            aria-current={i + 1 === current ? "step" : undefined}
            className={`h-1.5 rounded-full ${i + 1 <= current ? "bg-action" : "bg-border"}`}
          >
            <span className="sr-only">{step}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
