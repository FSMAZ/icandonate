"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { formatRelativeTime } from "@/lib/messages";

type PendingSchool = {
  id: string;
  name: string;
  board: string | null;
  createdAt: string;
  area: { id: string; name: string; district: string };
  submittedBy: { id: string; name: string; email: string } | null;
};

export default function AdminSchoolsPage() {
  const { data: session, status } = useSession();
  const [schools, setSchools] = useState<PendingSchool[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/schools?page=${p}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        return;
      }
      if (!res.ok) {
        setError(json.error ?? "Failed to load queue");
        return;
      }
      setSchools(json.schools ?? []);
      setPage(json.page ?? p);
      setTotalPages(json.totalPages ?? 1);
      setTotal(json.total ?? 0);
    } catch {
      setError("Failed to load queue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") load(1);
  }, [status, load]);

  async function approve(id: string) {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/schools/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "APPROVED" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Approve failed");
        return;
      }
      await load(page);
    } catch {
      setError("Approve failed");
    } finally {
      setBusyId(null);
    }
  }

  async function reject(id: string) {
    if (!rejectNote.trim()) {
      setError("Add a short rejection note");
      return;
    }
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/schools/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "REJECTED",
          reviewNote: rejectNote.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Reject failed");
        return;
      }
      setRejectId(null);
      setRejectNote("");
      await load(page);
    } catch {
      setError("Reject failed");
    } finally {
      setBusyId(null);
    }
  }

  if (status === "loading") {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <p className="muted">Loading…</p>
      </main>
    );
  }

  if (status === "unauthenticated") {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <p className="error-text">Please log in.</p>
        <Link href="/login" className="btn-primary mt-4 inline-flex">
          Login
        </Link>
      </main>
    );
  }

  if (forbidden) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="page-title">Admin</h1>
        <p className="mt-3 text-ink-muted">
          Your account ({session?.user?.email}) is not an admin. Ask a
          maintainer to set <code className="text-sm">isAdmin</code> on your
          user row.
        </p>
        <Link href="/dashboard" className="btn-secondary mt-6 inline-flex">
          Back to dashboard
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
        Admin
      </p>
      <h1 className="page-title">School verification</h1>
      <p className="mt-2 text-sm text-ink-muted">
        {total} pending · page {page} of {totalPages}
      </p>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/volunteers"
          className="text-moss underline-offset-2 hover:underline"
        >
          Volunteer interest
        </Link>
      </div>

      {error && (
        <p className="mt-4 error-text" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="mt-6 muted">Loading queue…</p>}

      {!loading && schools.length === 0 && (
        <p className="mt-8 muted">No pending school submissions.</p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {schools.map((s) => (
          <li key={s.id} className="panel !p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-ink">
                  {s.name}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {s.area.name} · {s.area.district}
                  {s.board ? ` · ${s.board}` : ""}
                </p>
                <p className="mt-1 text-xs text-ink-soft">
                  By{" "}
                  {s.submittedBy
                    ? `${s.submittedBy.name} (${s.submittedBy.email})`
                    : "unknown"}{" "}
                  · {formatRelativeTime(s.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-primary !min-h-10 !px-4 !py-2 text-sm"
                  disabled={busyId === s.id}
                  onClick={() => approve(s.id)}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn-secondary !min-h-10 !px-4 !py-2 text-sm"
                  disabled={busyId === s.id}
                  onClick={() => {
                    setRejectId(s.id);
                    setRejectNote("");
                  }}
                >
                  Reject
                </button>
              </div>
            </div>

            {rejectId === s.id && (
              <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                <label className="text-sm">
                  <span className="label-text">Rejection note</span>
                  <textarea
                    className="input mt-1.5 min-h-[80px]"
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Why this school was rejected"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn-primary !min-h-10 !px-4 !py-2 text-sm"
                    disabled={busyId === s.id}
                    onClick={() => reject(s.id)}
                  >
                    Confirm reject
                  </button>
                  <button
                    type="button"
                    className="btn-secondary !min-h-10 !px-4 !py-2 text-sm"
                    onClick={() => setRejectId(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            className="btn-secondary !min-h-10 !px-4"
            disabled={page <= 1 || loading}
            onClick={() => load(page - 1)}
          >
            Previous
          </button>
          <span className="text-sm text-ink-muted">
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary !min-h-10 !px-4"
            disabled={page >= totalPages || loading}
            onClick={() => load(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
}
