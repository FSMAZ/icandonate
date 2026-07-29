"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type MyRequest = {
  id: string;
  title: string;
  status: string;
  goalAmount: number;
  raisedAmount: number;
  createdAt: string;
  slug?: string | null;
  verification?: {
    status?: string | null;
    currentStage?: string | null;
    notes?: string | null;
  } | null;
};

function statusMeta(
  status: string,
  verificationStatus?: string | null,
  notes?: string | null,
) {
  const s = status.toUpperCase();
  const v = (verificationStatus || "").toUpperCase();
  const reason = notes?.trim() || "";

  if (s === "CANCELLED") {
    return {
      label: "Deleted",
      detail: reason
        ? `Closed. Reason: ${reason}`
        : "This request was closed and removed from public listings.",
      className: "border-red-200 bg-red-50 text-red-800",
      badge: "bg-red-700 text-white",
    };
  }
  if (s === "REJECTED" || v === "REJECTED") {
    return {
      label: "Rejected",
      detail: reason
        ? `Admin declined this request. Reason: ${reason}`
        : "Admin declined this request. You can submit a new one with clearer documents.",
      className: "border-red-200 bg-red-50 text-red-800",
      badge: "bg-red-700 text-white",
    };
  }
  if (s === "NEEDS_MORE_INFORMATION" || v === "NEEDS_MORE_INFORMATION") {
    return {
      label: "More information needed",
      detail:
        "Admin asked for updates. Check notifications or resubmit documents.",
      className: "border-amber-200 bg-amber-50 text-amber-900",
      badge: "bg-amber-700 text-white",
    };
  }
  if (s === "PUBLISHED" || s === "APPROVED" || s === "FUNDED") {
    return {
      label: s === "FUNDED" ? "Funded" : "Approved & live",
      detail:
        s === "FUNDED"
          ? "Goal reached. Disbursement to the school is in progress."
          : "Approved by admin and visible for public donations. Mark done when the need is fulfilled.",
      className: "border-moss/30 bg-moss/10 text-ink",
      badge: "bg-moss text-sand",
    };
  }
  if (s === "COMPLETED") {
    return {
      label: "Done",
      detail: "Marked complete. Removed from open public listings.",
      className: "border-border bg-sand/60 text-ink",
      badge: "bg-wall text-sand",
    };
  }
  if (s === "UNDER_REVIEW" || v === "IN_PROGRESS") {
    return {
      label: "Under review",
      detail: "An admin picked up your request and is checking the documents.",
      className: "border-wall/25 bg-sand-deep/50 text-ink",
      badge: "bg-wall text-sand",
    };
  }
  return {
    label: "Pending review",
    detail:
      "Sent to admin. Your request stays private until an admin starts review and approves it.",
    className: "border-wall/20 bg-sand/70 text-ink",
    badge: "bg-wall text-sand",
  };
}

export function MyFeeRequests({
  highlightSubmitted,
}: {
  highlightSubmitted?: boolean;
}) {
  const [rows, setRows] = useState<MyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/assist/cases?type=EDUCATION_FEES", {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) setError(json.error || "Could not load your requests");
      else setRows((json.cases ?? json.campaigns ?? []) as MyRequest[]);
    } catch {
      setError("Could not load your requests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function runAction(
    id: string,
    action: "complete" | "delete",
  ) {
    setActionError("");
    if (action === "delete") {
      const ok = window.confirm(
        "Delete this request? It will leave public listings and cannot be undone.",
      );
      if (!ok) return;
    } else {
      const ok = window.confirm(
        "Mark this need as done? The campaign will close and leave open listings.",
      );
      if (!ok) return;
    }
    setBusyId(id);
    try {
      const res = await fetch(`/api/assist/cases/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason:
            action === "delete"
              ? "Withdrawn by the person who created this request."
              : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed");
      await load();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <section className="mb-8 rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-ink-muted">Loading your requests…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mb-8 rounded-2xl border border-border bg-surface p-5">
        <p className="error-text">{error}</p>
      </section>
    );
  }

  if (rows.length === 0 && !highlightSubmitted) return null;

  return (
    <section className="mb-8">
      {highlightSubmitted ? (
        <div
          className="mb-4 rounded-2xl border border-moss/30 bg-moss/10 px-5 py-4 text-center motion-scale-in"
          role="status"
        >
          <p className="font-display text-lg font-semibold text-ink">
            Your request was sent to admin
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            It will appear in the public list only after approval. Track status
            below.
          </p>
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">
            Your requests
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            After approval you can mark done or delete. Done / deleted requests
            leave open listings automatically.
          </p>
        </div>
        <Link
          href="/assist/fee/new"
          className="text-sm font-semibold text-wall underline"
        >
          New request
        </Link>
      </div>

      {actionError ? (
        <p className="mb-3 error-text" role="alert">
          {actionError}
        </p>
      ) : null}

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-sm text-ink-muted">
          No requests yet.
        </p>
      ) : (
        <ul className="grid gap-3">
          {rows.map((row) => {
            const meta = statusMeta(
              row.status,
              row.verification?.status,
              row.verification?.notes,
            );
            const isLive =
              row.status === "PUBLISHED" || row.status === "FUNDED";
            const canManage =
              isLive ||
              row.status === "PENDING_VERIFICATION" ||
              row.status === "UNDER_REVIEW" ||
              row.status === "APPROVED";
            const canComplete = isLive;
            const canDelete =
              canManage &&
              row.status !== "COMPLETED" &&
              row.status !== "CANCELLED" &&
              row.status !== "REJECTED" &&
              Number(row.raisedAmount || 0) === 0;

            return (
              <li
                key={row.id}
                className={`rounded-2xl border px-4 py-4 ${meta.className}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base font-semibold text-ink">
                      {row.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Submitted{" "}
                      {new Date(row.createdAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                      {" · "}
                      Goal Rs {Number(row.goalAmount || 0).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${meta.badge}`}
                  >
                    {meta.label}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {meta.detail}
                </p>

                {(canComplete || canDelete) && (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {canComplete ? (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => void runAction(row.id, "complete")}
                        className="rounded-xl border border-moss/40 bg-moss/15 px-3 py-3 text-left transition hover:bg-moss/25"
                      >
                        <p className="text-sm font-semibold text-ink">
                          Mark as done
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          Need fulfilled. Removes from open listings.
                        </p>
                      </button>
                    ) : null}
                    {canDelete ? (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => void runAction(row.id, "delete")}
                        className="rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-left transition hover:bg-red-100"
                      >
                        <p className="text-sm font-semibold text-red-900">
                          Delete request
                        </p>
                        <p className="mt-0.5 text-xs text-red-800/80">
                          Withdraw and remove from listings.
                        </p>
                      </button>
                    ) : null}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {isLive && row.slug ? (
                    <Link
                      href={`/assist/c/${row.slug}`}
                      className="btn-primary !min-h-9 px-3 text-xs"
                    >
                      Open campaign
                    </Link>
                  ) : null}
                  <Link
                    href="/assist/fee/new"
                    className="btn-secondary !min-h-9 px-3 text-xs"
                  >
                    Submit another
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
