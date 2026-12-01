import type { ClaimStatus } from "@claimsmart/shared";
import type { ComponentType } from "react";
import { STATUS_LABELS } from "../lib/labels";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  PencilIcon,
  SearchIcon,
  SendIcon,
  UndoIcon,
  XCircleIcon,
} from "./icons";

// PRD 9.1: every status is a colour, an icon AND a word, never colour alone,
// so colour-blind and screen-reader users get the same information.
const STYLES: Record<ClaimStatus, { classes: string; Icon: ComponentType<{ size?: number }> }> = {
  Draft: { classes: "bg-st-neutral-bg text-st-neutral", Icon: PencilIcon },
  Submitted: { classes: "bg-st-submitted-bg text-st-submitted", Icon: SendIcon },
  InReview: { classes: "bg-st-review-bg text-st-review", Icon: SearchIcon },
  MoreInfoNeeded: { classes: "bg-warning-bg text-warning", Icon: AlertCircleIcon },
  Approved: { classes: "bg-st-approved-bg text-st-approved", Icon: CheckCircleIcon },
  Rejected: { classes: "bg-danger-bg text-danger", Icon: XCircleIcon },
  Withdrawn: { classes: "bg-st-neutral-bg text-st-neutral", Icon: UndoIcon },
};

export function StatusChip({ status, label }: { status: ClaimStatus; label?: string }) {
  const { classes, Icon } = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-semibold ${classes}`}
    >
      <Icon size={15} />
      {label ?? STATUS_LABELS[status]}
    </span>
  );
}
