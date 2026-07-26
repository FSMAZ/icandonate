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
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-border bg-sand/40 text-xs uppercase tracking-wide text-moss">
          <tr>
            <th className="px-4 py-3 font-semibold">Campaign</th>
            <th className="px-4 py-3 font-semibold">Type</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold">Raised</th>
            <th className="px-4 py-3 font-semibold">Beneficiary</th>
            <th className="px-4 py-3 font-semibold" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const href = tab
              ? `/admin/requests/${row.id}?tab=${tab}`
              : `/admin/requests/${row.id}`;
            return (
              <tr
                key={row.id}
                className="border-b border-border/60 last:border-0 hover:bg-sand/30"
              >
                <td className="px-4 py-3">
                  <p className="font-semibold text-ink">{row.title}</p>
                  <p className="text-xs text-ink-muted">
                    {row.creator?.name ?? "—"} ·{" "}
                    {new Date(row.createdAt).toLocaleDateString()}
                  </p>
                </td>
                <td className="px-4 py-3 text-ink-muted">{row.type}</td>
                <td className="px-4 py-3">
                  <span className="text-xs font-semibold uppercase text-moss">
                    {row.status}
                  </span>
                  {row.verification?.currentStage ? (
                    <p className="text-[11px] text-ink-soft">
                      {row.verification.currentStage}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-ink-muted">
                  Rs {row.raisedAmount.toLocaleString()} /{" "}
                  {row.goalAmount.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-ink-muted">
                  {row.beneficiary?.fullName ?? "—"}
                  {row.school?.name ? (
                    <span className="block text-[11px]">{row.school.name}</span>
                  ) : null}
                  {row.hospital?.name ? (
                    <span className="block text-[11px]">
                      {row.hospital.name}
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={href} className="text-sm font-semibold text-wall">
                    Open →
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
