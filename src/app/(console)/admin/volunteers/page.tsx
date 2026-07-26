"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { formatRelativeTime } from "@/lib/messages";

type VolunteerRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  areaName: string;
  address: string;
  hoursPerWeek: string;
  mode: string;
  notes: string;
  status: string;
  createdAt: string;
};

const STATUS_TABS = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "archived", label: "Archived" },
  { id: "all", label: "All" },
] as const;

function modeLabel(mode: string) {
  if (mode === "on_ground") return "On ground";
  if (mode === "digital") return "Digital";
  if (mode === "both") return "Both";
  return mode;
}

export default function AdminVolunteersPage() {
  const { data: session, status } = useSession();
  const [rows, setRows] = useState<VolunteerRow[]>([]);
  const [filter, setFilter] = useState<string>("new");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (p: number, statusFilter: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/admin/volunteers?page=${p}&status=${statusFilter}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        return;
      }
      if (!res.ok) {
        setError(json.error ?? "Failed to load volunteers");
        return;
      }
      setRows(json.volunteers ?? []);
      setPage(json.page ?? p);
      setTotalPages(json.totalPages ?? 1);
      setTotal(json.total ?? 0);
    } catch {
      setError("Failed to load volunteers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      void load(1, filter);
    }
  }, [status, filter, load]);

  async function setStatus(id: string, next: "new" | "contacted" | "archived") {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/volunteers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Update failed");
        return;
      }
      await load(page, filter);
    } catch {
      setError("Update failed");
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
          Your account ({session?.user?.email}) is not an admin.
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
      <h1 className="page-title">Volunteer interest</h1>
      <p className="mt-2 text-sm text-ink-muted">
        {total} · page {page} of {totalPages}
      </p>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <Link href="/admin/schools" className="text-moss underline-offset-2 hover:underline">
          School queue
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={
              filter === tab.id
                ? "btn-primary !min-h-0 !px-3 !py-1.5 text-sm"
                : "btn-secondary !min-h-0 !px-3 !py-1.5 text-sm"
            }
            onClick={() => {
              setFilter(tab.id);
              setPage(1);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 error-text" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="mt-6 muted">Loading…</p>}

      {!loading && rows.length === 0 && (
        <p className="mt-8 muted">No volunteer submissions here.</p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {rows.map((v) => (
          <li key={v.id} className="panel !p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-ink">
                  {v.name}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {v.email} · {v.phone}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {v.city} · {v.areaName || "Area n/a"}
                  {v.address ? ` · ${v.address}` : ""}
                </p>
                <p className="mt-1 text-sm text-ink">
                  {v.hoursPerWeek} hrs/week · {modeLabel(v.mode)}
                </p>
                {v.notes ? (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-ink-muted">
                    {v.notes}
                  </p>
                ) : null}
                <p className="mt-2 text-xs text-ink-soft">
                  {v.status} · {formatRelativeTime(v.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {v.status !== "contacted" && (
                  <button
                    type="button"
                    className="btn-secondary !min-h-0 !px-3 !py-1.5 text-sm"
                    disabled={busyId === v.id}
                    onClick={() => void setStatus(v.id, "contacted")}
                  >
                    Mark contacted
                  </button>
                )}
                {v.status !== "archived" && (
                  <button
                    type="button"
                    className="btn-secondary !min-h-0 !px-3 !py-1.5 text-sm"
                    disabled={busyId === v.id}
                    onClick={() => void setStatus(v.id, "archived")}
                  >
                    Archive
                  </button>
                )}
                {v.status !== "new" && (
                  <button
                    type="button"
                    className="btn-secondary !min-h-0 !px-3 !py-1.5 text-sm"
                    disabled={busyId === v.id}
                    onClick={() => void setStatus(v.id, "new")}
                  >
                    Mark new
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between gap-3">
          <button
            type="button"
            className="btn-secondary"
            disabled={page <= 1 || loading}
            onClick={() => void load(page - 1, filter)}
          >
            Previous
          </button>
          <span className="text-sm text-ink-muted">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={page >= totalPages || loading}
            onClick={() => void load(page + 1, filter)}
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
}
