import { ClaimType, formatDate, formatRand } from "@claimsmart/shared";
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { useQueue, useQueueSummary } from "../../api/assessor";
import { Checkbox } from "../../components/Checkbox";
import { ErrorState } from "../../components/ErrorState";
import { FlagChip } from "../../components/FlagChip";
import { Select } from "../../components/Select";
import { Skeleton } from "../../components/Skeleton";
import { StatusChip } from "../../components/StatusChip";
import { CLAIM_TYPE_LABELS, STATUS_LABELS } from "../../lib/labels";

// S7 (PRD 8.2, US13): the assessor's queue. Filters live in the web address
// (T-NAV-6) so a view can be bookmarked or shared. It opens on OPEN claims only,
// so finished claims don't sit at the top (question 21e).

const OPEN = "Submitted,InReview,MoreInfoNeeded";
const STATUS_OPTIONS = [
  { value: "open", label: "Open claims" },
  ...(
    ["Submitted", "InReview", "MoreInfoNeeded", "Approved", "Rejected", "Withdrawn"] as const
  ).map((s) => ({
    value: s,
    label: STATUS_LABELS[s],
  })),
  { value: "all", label: "All claims" },
];
const FILTER_KEYS = ["status", "claimType", "assigned", "q", "sort", "page"];

export function ClaimsQueue() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "open";
  const page = Number(params.get("page") ?? "1");
  const sort = params.get("sort") ?? "oldest";

  // What the API is asked for.
  const api = new URLSearchParams();
  if (status === "open") api.set("status", OPEN);
  else if (status !== "all") api.set("status", status);
  for (const key of ["claimType", "assigned", "q", "sort", "page"]) {
    const value = params.get(key);
    if (value) api.set(key, value);
  }
  const queue = useQueue(api.toString());
  const summary = useQueueSummary();

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };
  const filtered = FILTER_KEYS.some((k) => params.has(k));

  const [search, setSearch] = useState(params.get("q") ?? "");
  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    update({ q: search.trim() || null });
  };

  const tiles: Array<[string, number | undefined]> = [
    ["Submitted", summary.data?.submitted],
    ["In review", summary.data?.inReview],
    ["More info needed", summary.data?.moreInfoNeeded],
    ["Decided this week", summary.data?.decidedThisWeek],
  ];

  const result = queue.data;
  const first = result && result.total > 0 ? (result.page - 1) * result.pageSize + 1 : 0;
  const last = result ? Math.min(result.page * result.pageSize, result.total) : 0;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Claims queue</h1>
        {summary.data && summary.data.submitted > 0 && (
          <span className="rounded-full bg-st-submitted-bg px-2.5 py-1 text-sm font-semibold text-st-submitted">
            {summary.data.submitted} new
          </span>
        )}
      </div>

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col rounded-card border border-border bg-surface px-4 py-3"
          >
            <span className="text-sm text-muted">{label}</span>
            <span className="text-2xl font-bold tabular-nums">{value ?? "–"}</span>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-full sm:w-52">
          <Select
            label="Status"
            value={status}
            options={STATUS_OPTIONS}
            onChange={(e) => update({ status: e.target.value === "open" ? null : e.target.value })}
          />
        </div>
        <div className="w-full sm:w-60">
          <Select
            label="Claim type"
            value={params.get("claimType") ?? ""}
            options={[
              { value: "", label: "All types" },
              ...Object.values(ClaimType).map((t) => ({ value: t, label: CLAIM_TYPE_LABELS[t] })),
            ]}
            onChange={(e) => update({ claimType: e.target.value })}
          />
        </div>
        <Checkbox
          label="Assigned to me"
          checked={params.get("assigned") === "me"}
          onChange={(e) => update({ assigned: e.target.checked ? "me" : null })}
        />
        <form onSubmit={submitSearch} className="flex min-w-60 flex-1 flex-col gap-1.5">
          <label htmlFor="queue-search" className="text-sm font-semibold">
            Search claim number
          </label>
          <input
            id="queue-search"
            type="search"
            value={search}
            placeholder="CS-2026-…"
            onChange={(e) => setSearch(e.target.value)}
            className="h-12 rounded-control border border-border bg-surface px-3"
          />
        </form>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setParams(new URLSearchParams());
            }}
            className="h-12 font-semibold text-action underline-offset-4 hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {queue.isError ? (
        <ErrorState onRetry={() => void queue.refetch()} />
      ) : queue.isPending ? (
        <Skeleton lines={5} label="Loading the queue" />
      ) : result!.total === 0 ? (
        <div className="rounded-card border border-dashed border-border bg-surface px-6 py-10 text-center text-muted">
          No claims match these filters.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="overflow-x-auto rounded-card border border-border bg-surface">
            <table className="w-full min-w-[960px] border-collapse text-sm">
              <caption className="sr-only">Claims</caption>
              <thead>
                <tr className="bg-bg text-left text-muted">
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Claim number
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Policyholder
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Claim type
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Incident date
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    <SortButton
                      label="Claimed amount"
                      active={sort.startsWith("amount")}
                      down={sort !== "amountLow"}
                      onClick={() =>
                        update({ sort: sort === "amountHigh" ? "amountLow" : "amountHigh" })
                      }
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Flags
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Assigned to
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    <SortButton
                      label="Days since submitted"
                      active={!sort.startsWith("amount")}
                      down={sort !== "newest"}
                      onClick={() => update({ sort: sort === "newest" ? null : "newest" })}
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                {result!.items.map((c) => (
                  <tr key={c.id} className="border-t border-border hover:bg-bg">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                      <Link
                        to={`/assessor/claims/${c.id}`}
                        className="text-action underline-offset-4 hover:underline"
                      >
                        {c.claimNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{c.policyholderName}</td>
                    <td className="px-4 py-3">{CLAIM_TYPE_LABELS[c.claimType]}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {c.incidentDate ? formatDate(c.incidentDate) : "–"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {formatRand(c.claimedAmountCents)}
                    </td>
                    <td className="px-4 py-3">
                      {c.flags.length === 0 ? (
                        <span className="text-muted">None</span>
                      ) : (
                        <span className="flex flex-wrap gap-1">
                          {c.flags.map((f) => (
                            <FlagChip key={f} flag={f} />
                          ))}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={c.status} />
                    </td>
                    <td className="px-4 py-3">
                      {c.assignedAssessor?.name ?? <span className="text-muted">Unassigned</span>}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {c.daysSinceSubmitted ?? "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
            <span>
              Showing {first}–{last} of {result!.total}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => update({ page: String(page - 1) })}
                className="h-11 rounded-control border border-border bg-surface px-4 font-semibold text-ink disabled:cursor-not-allowed disabled:text-muted"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={last >= result!.total}
                onClick={() => update({ page: String(page + 1) })}
                className="h-11 rounded-control border border-border bg-surface px-4 font-semibold text-ink disabled:cursor-not-allowed disabled:text-muted"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SortButton({
  label,
  active,
  down,
  onClick,
}: {
  label: string;
  active: boolean;
  down: boolean;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 font-semibold"
      aria-label={`Sort by ${label.toLowerCase()}`}
    >
      {label}
      <span aria-hidden="true">{active ? (down ? "↓" : "↑") : "↕"}</span>
    </button>
  );
}
