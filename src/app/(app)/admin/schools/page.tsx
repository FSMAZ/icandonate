"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type SchoolRow = {
  id: string;
  name: string;
  board: string | null;
  status: string;
  createdAt: string;
  area?: { name: string; district: string; town?: string } | null;
  submittedBy?: { name: string; email: string } | null;
  _count?: { campaigns: number };
};

export default function AdminSchoolsPage() {
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const load = useCallback(async () => {
    const q = pendingOnly ? "?pending=1" : "";
    const res = await fetch(`/api/admin/schools${q}`, { cache: "no-store" });
    if (res.status === 401 || res.status === 403) {
      setForbidden(true);
      return;
    }
    const json = await res.json();
    if (!res.ok) setError(json.error || "Failed");
    else setSchools(json.schools ?? []);
  }, [pendingOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  async function patch(id: string, status: "APPROVED" | "REJECTED", note?: string) {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/schools/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewNote: note || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setRejectId(null);
      setRejectNote("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusyId(null);
    }
  }

  if (forbidden) {
    return <p className="text-ink-muted">Admin access required.</p>;
  }

  return (
    <main>
      <AdminPageHeader
        title="Schools"
        description="Institution directory and pending approvals."
        actions={
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={pendingOnly}
              onChange={(e) => setPendingOnly(e.target.checked)}
            />
            Pending only
          </label>
        }
      />
      {error ? <p className="error-text mb-3">{error}</p> : null}

      <ul className="space-y-2">
        {schools.length === 0 ? (
          <li className="text-sm text-ink-muted">No schools found.</li>
        ) : (
          schools.map((s) => (
            <li
              key={s.id}
              className="rounded-xl border border-border/70 px-3 py-3 text-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-xs text-ink-muted">
                    {s.status}
                    {s.board ? ` · ${s.board}` : ""}
                    {s.area
                      ? ` · ${s.area.name}, ${s.area.district}`
                      : ""}
                    {typeof s._count?.campaigns === "number"
                      ? ` · ${s._count.campaigns} campaigns`
                      : ""}
                  </p>
                  {s.submittedBy ? (
                    <p className="text-[11px] text-ink-soft">
                      Submitted by {s.submittedBy.name} ({s.submittedBy.email})
                    </p>
                  ) : null}
                </div>
                {s.status === "PENDING" ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-primary text-sm"
                      disabled={busyId === s.id}
                      onClick={() => void patch(s.id, "APPROVED")}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn-secondary text-sm"
                      disabled={busyId === s.id}
                      onClick={() =>
                        setRejectId(rejectId === s.id ? null : s.id)
                      }
                    >
                      Reject
                    </button>
                  </div>
                ) : null}
              </div>
              {rejectId === s.id ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    className="input flex-1"
                    placeholder="Rejection note"
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-secondary text-sm"
                    disabled={busyId === s.id}
                    onClick={() => void patch(s.id, "REJECTED", rejectNote)}
                  >
                    Confirm reject
                  </button>
                </div>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
