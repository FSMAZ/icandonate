"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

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
      detail: reason ? `Closed · ${reason}` : "Removed from listings.",
      tone: "danger" as const,
    };
  }
  if (s === "REJECTED" || v === "REJECTED") {
    return {
      label: "Rejected",
      detail: reason
        ? reason
        : "Declined by admin. You can submit a new request.",
      tone: "danger" as const,
    };
  }
  if (s === "NEEDS_MORE_INFORMATION" || v === "NEEDS_MORE_INFORMATION") {
    return {
      label: "Needs update",
      detail: "Admin asked for more information.",
      tone: "warn" as const,
    };
  }
  if (s === "PUBLISHED" || s === "APPROVED" || s === "FUNDED") {
    return {
      label: s === "FUNDED" ? "Funded" : "Live",
      detail:
        s === "FUNDED"
          ? "Goal reached · school disbursement in progress."
          : "Visible for public donations.",
      tone: "live" as const,
    };
  }
  if (s === "COMPLETED") {
    return {
      label: "Done",
      detail: "Closed and removed from open listings.",
      tone: "neutral" as const,
    };
  }
  if (s === "UNDER_REVIEW" || v === "IN_PROGRESS") {
    return {
      label: "In review",
      detail: "An admin is checking your documents.",
      tone: "review" as const,
    };
  }
  return {
    label: "Pending",
    detail: "Waiting for admin review. Not public yet.",
    tone: "pending" as const,
  };
}

const toneClass: Record<
  ReturnType<typeof statusMeta>["tone"],
  { card: string; badge: string }
> = {
  danger: {
    card: "border-red-200/80 bg-red-50/60",
    badge: "bg-red-700 text-white",
  },
  warn: {
    card: "border-amber-200/80 bg-amber-50/50",
    badge: "bg-amber-700 text-white",
  },
  live: {
    card: "border-moss/25 bg-moss/10",
    badge: "bg-moss text-sand",
  },
  review: {
    card: "border-wall/20 bg-sand-deep/40",
    badge: "bg-wall text-sand",
  },
  pending: {
    card: "border-border bg-surface",
    badge: "bg-wall text-sand",
  },
  neutral: {
    card: "border-border bg-sand/50",
    badge: "bg-wall text-sand",
  },
};

function RequestMenu({
  open,
  onToggle,
  onClose,
  canComplete,
  canDelete,
  busy,
  onComplete,
  onDelete,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  canComplete: boolean;
  canDelete: boolean;
  busy: boolean;
  onComplete: () => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!canComplete && !canDelete) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Request actions"
        aria-expanded={open}
        disabled={busy}
        onClick={onToggle}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-ink-muted transition hover:border-wall hover:text-ink"
      >
        <span className="text-lg leading-none" aria-hidden>
          ···
        </span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+0.35rem)] z-20 min-w-[11rem] overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-[0_16px_36px_-18px_rgba(101,67,33,0.55)]"
        >
          {canComplete ? (
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={() => {
                onClose();
                onComplete();
              }}
              className="block w-full px-3.5 py-2.5 text-left text-sm font-medium text-ink hover:bg-sand"
            >
              Mark as done
            </button>
          ) : null}
          {canDelete ? (
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={() => {
                onClose();
                onDelete();
              }}
              className="block w-full px-3.5 py-2.5 text-left text-sm font-medium text-red-800 hover:bg-red-50"
            >
              Delete
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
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
  const [menuId, setMenuId] = useState<string | null>(null);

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

  async function runAction(id: string, action: "complete" | "delete") {
    setActionError("");
    if (action === "delete") {
      const ok = window.confirm(
        "Delete this request? It will leave public listings and cannot be undone.",
      );
      if (!ok) return;
    } else {
      const ok = window.confirm(
        "Mark this need as done? It will close and leave open listings.",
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
      <section className="mb-8 rounded-[1.5rem] border border-border bg-surface p-5">
        <p className="text-sm text-ink-muted">Loading your requests…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mb-8 rounded-[1.5rem] border border-border bg-surface p-5">
        <p className="error-text">{error}</p>
      </section>
    );
  }

  if (rows.length === 0 && !highlightSubmitted) return null;

  return (
    <section className="mb-10">
      {highlightSubmitted ? (
        <div
          className="mb-4 rounded-[1.5rem] border border-moss/30 bg-moss/10 px-5 py-4 text-center motion-scale-in"
          role="status"
        >
          <p className="font-display text-lg font-semibold text-ink">
            Request sent to admin
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            It stays private until approval. Track status below.
          </p>
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">
            Your requests
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Manage from the ··· menu when you need to.
          </p>
        </div>
        <Link href="/assist/fee/new" className="btn-secondary !min-h-9 px-3 text-xs">
          New request
        </Link>
      </div>

      {actionError ? (
        <p className="mb-3 error-text" role="alert">
          {actionError}
        </p>
      ) : null}

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-ink-muted">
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
            const tones = toneClass[meta.tone];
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
                className={`rounded-[1.35rem] border px-4 py-4 sm:px-5 ${tones.card}`}
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-base font-semibold text-ink sm:text-lg">
                        {row.title}
                      </p>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${tones.badge}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted sm:text-sm">
                      {new Date(row.createdAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                      <span className="mx-1.5 text-border">·</span>
                      Needed Rs {Number(row.goalAmount || 0).toLocaleString()}
                      {Number(row.raisedAmount || 0) > 0 ? (
                        <>
                          <span className="mx-1.5 text-border">·</span>
                          Confirmed Rs{" "}
                          {Number(row.raisedAmount || 0).toLocaleString()}
                        </>
                      ) : null}
                    </p>
                    <p className="mt-2 text-sm text-ink-muted">{meta.detail}</p>
                  </div>

                  <RequestMenu
                    open={menuId === row.id}
                    onToggle={() =>
                      setMenuId((id) => (id === row.id ? null : row.id))
                    }
                    onClose={() => setMenuId(null)}
                    canComplete={canComplete}
                    canDelete={canDelete}
                    busy={busyId === row.id}
                    onComplete={() => void runAction(row.id, "complete")}
                    onDelete={() => void runAction(row.id, "delete")}
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-border/60 pt-3">
                  {isLive && row.slug ? (
                    <Link
                      href={`/assist/c/${row.slug}`}
                      className="btn-primary !min-h-9 px-3.5 text-xs"
                    >
                      Open campaign
                    </Link>
                  ) : null}
                  <Link
                    href="/assist/fee/new"
                    className="btn-secondary !min-h-9 px-3.5 text-xs"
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
