"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { formatRelativeTime } from "@/lib/messages";

type CareerRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  schoolName: string;
  schoolCampus: string;
  schoolLocation: string;
  schoolCity: string;
  schoolDistrict: string;
  schoolArea: string;
  schoolAddress: string;
  schoolLandmark: string;
  schoolPhone: string;
  schoolType: string;
  schoolBoard: string;
  schoolLevel: string;
  schoolGender: string;
  schoolShift: string;
  applicantRole: string;
  subjects: string;
  status: string;
  createdAt: string;
};

const STATUS_TABS = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "archived", label: "Archived" },
  { id: "all", label: "All" },
] as const;

export default function AdminCareersPage() {
  const { data: session, status } = useSession();
  const [rows, setRows] = useState<CareerRow[]>([]);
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
        `/api/admin/careers?page=${p}&status=${statusFilter}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        return;
      }
      if (!res.ok) {
        setError(json.error ?? "Failed to load applications");
        return;
      }
      setRows(json.applications ?? []);
      setPage(json.page ?? p);
      setTotalPages(json.totalPages ?? 1);
      setTotal(json.total ?? 0);
    } catch {
      setError("Failed to load applications");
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
      const res = await fetch(`/api/admin/careers/${id}`, {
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
        <Link href="/ops/login" className="btn-primary mt-4 inline-flex">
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
      <h1 className="page-title">Teacher researcher applications</h1>
      <p className="mt-2 text-sm text-ink-muted">
        {total} · page {page} of {totalPages}
      </p>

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
        <p className="mt-8 muted">No teacher researcher applications here.</p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.id} className="panel !p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-ink">
                  {row.name}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {row.email} · {row.phone}
                </p>
                <p className="mt-1 text-sm text-ink">
                  {row.schoolName}
                  {row.schoolCampus ? ` · ${row.schoolCampus}` : ""}
                  {row.schoolType ? ` · ${row.schoolType}` : ""}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {[
                    row.applicantRole,
                    row.schoolBoard,
                    row.schoolLevel,
                    row.schoolGender,
                    row.schoolShift,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {[row.schoolArea, row.schoolDistrict, row.schoolCity]
                    .filter(Boolean)
                    .join(", ") || row.schoolLocation}
                </p>
                {row.schoolAddress ? (
                  <p className="mt-1 text-sm text-ink-muted">{row.schoolAddress}</p>
                ) : null}
                {row.schoolLandmark ? (
                  <p className="mt-1 text-sm text-ink-muted">
                    Landmark: {row.schoolLandmark}
                  </p>
                ) : null}
                {row.schoolPhone ? (
                  <p className="mt-1 text-sm text-ink-muted">
                    School phone: {row.schoolPhone}
                  </p>
                ) : null}
                <p className="mt-2 text-xs text-ink-soft">
                  {row.status} · {formatRelativeTime(row.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {row.status !== "contacted" && (
                  <button
                    type="button"
                    className="btn-secondary !min-h-0 !px-3 !py-1.5 text-sm"
                    disabled={busyId === row.id}
                    onClick={() => void setStatus(row.id, "contacted")}
                  >
                    Mark contacted
                  </button>
                )}
                {row.status !== "archived" && (
                  <button
                    type="button"
                    className="btn-secondary !min-h-0 !px-3 !py-1.5 text-sm"
                    disabled={busyId === row.id}
                    onClick={() => void setStatus(row.id, "archived")}
                  >
                    Archive
                  </button>
                )}
                {row.status !== "new" && (
                  <button
                    type="button"
                    className="btn-secondary !min-h-0 !px-3 !py-1.5 text-sm"
                    disabled={busyId === row.id}
                    onClick={() => void setStatus(row.id, "new")}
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
