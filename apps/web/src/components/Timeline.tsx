import type { ClaimEventAction } from "@claimsmart/shared";
import type { ClaimEvent } from "../api/types";
import { formatDateTime } from "../lib/format";

// BR12 on S6: what happened to the claim, newest first.

const LABELS: Record<ClaimEventAction, string> = {
  Created: "Draft created",
  Submitted: "Submitted",
  ReviewStarted: "In review",
  ReviewTakenOver: "Review taken over",
  MoreInfoRequested: "More information requested",
  ReplyAdded: "Reply sent",
  DocumentAdded: "Document added",
  Approved: "Approved",
  Rejected: "Rejected",
  Withdrawn: "Withdrawn",
};

export function Timeline({ events, label = "Timeline" }: { events: ClaimEvent[]; label?: string }) {
  const newestFirst = [...events].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <ol aria-label={label} className="flex flex-col">
      {newestFirst.map((event) => (
        <li key={event.id} className="relative border-l-2 border-border pb-4 pl-5 last:pb-0">
          <span
            aria-hidden="true"
            className="absolute -left-[7px] top-1.5 size-3 rounded-full border-2 border-surface bg-action"
          />
          <p className="font-semibold">
            {LABELS[event.action]}
            {event.actor.role === "Assessor" ? ` · ${event.actor.name} (Assessor)` : ""}
            <span className="font-normal text-muted"> · {formatDateTime(event.createdAt)}</span>
          </p>
          {event.comment && <p className="mt-1 text-muted">“{event.comment}”</p>}
        </li>
      ))}
    </ol>
  );
}
