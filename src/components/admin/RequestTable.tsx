"use client";

import Link from "next/link";

export type RequestRow = {
  id: string;
  type: string;
  title: string;
  status: string;
  goalAmount: number;
  raisedAmount: number;
  createdAt: string;
  creator?: { name: string; email: string } | null;
  beneficiary?: { fullName: string } | null;
  school?: { name: string } | null;
  hospital?: { name: string } | null;
  verification?: { currentStage?: string; status?: string } | null;
};

function statusLabel(status: string) {
  const s = status.toUpperCase();
  if (s === "PENDING_VERIFICATION") return "Incoming";
  if (s === "UNDER_REVIEW") return "In review";
  if (s === "PUBLISHED" || s === "APPROVED") return "Live";
  if (s === "REJECTED") return "Rejected";
  if (s === "CANCELLED") return "Deleted";
  return status.replaceAll("_", " ");
}

function statusClass(status: string) {
  const s = status.toUpperCase();
  if (s === "PENDING_VERIFICATION") return "bg-wall text-sand";
  if (s === "UNDER_REVIEW") return "bg-amber-700 text-white";
  if (s === "PUBLISHED" || s === "APPROVED") return "bg-moss text-sand";
  if (s === "REJECTED" || s === "CANCELLED") return "bg-red-700 text-white";
  return "bg-sand-deep text-ink";
}

export function RequestTable({
  rows,
  tab,
  empty = "No campaigns found.",
}: {
  rows: RequestRow[];
  tab?: string;
  empty?: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="rounded-xl bg-sand/50 px-4 py-3 text-sm text-ink-muted">
        {empty}
      </p>
    );
  }

  return (
    <ul className="grid gap-3">
      {rows.map((row) => {
        const href = tab
          ? `/admin/requests/${row.id}?tab=${tab}`
          : `/admin/requests/${row.id}`;
        const pending = row.status === "PENDING_VERIFICATION";
        const reviewing = row.status === "UNDER_REVIEW";
        return (
          <li
            key={row.id}
            className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${statusClass(row.status)}`}
                  >
                    {statusLabel(row.status)}
                  </span>
                  <span className="text-xs text-ink-soft">
                    {row.type.replaceAll("_", " ")}
                  </span>
                </div>
                <p className="mt-2 font-display text-lg font-semibold text-ink">
                  {row.title}
                </p>
                <p className="mt-0.5 text-sm text-ink-muted">
                  {row.beneficiary?.fullName ?? "Beneficiary"}
                  {row.school?.name ? ` · ${row.school.name}` : ""}
                  {row.hospital?.name ? ` · ${row.hospital.name}` : ""}
                </p>
                <p className="mt-1 text-xs text-ink-soft">
                  {row.creator?.name ?? "-"} ·{" "}
                  {new Date(row.createdAt).toLocaleString()} · Goal Rs{" "}
                  {row.goalAmount.toLocaleString()}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:items-end">
                <Link href={href} className="btn-primary !min-h-10 px-4 text-sm">
                  {pending
                    ? "Pick up & review"
                    : reviewing
                      ? "Continue review"
                      : "Open"}
                </Link>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
