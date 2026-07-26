"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Listing = {
  id: string;
  type: string;
  status: string;
  school: string;
  grade: string;
  booksDetail: string;
  city: string;
  createdAt: string;
  user: { name: string; email: string };
  _count: { messages: number; views: number };
};

export default function AdminBooksPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/listings", { cache: "no-store" });
    if (res.status === 401 || res.status === 403) {
      setForbidden(true);
      return;
    }
    const json = await res.json();
    if (!res.ok) setError(json.error || "Failed");
    else setListings(json.listings ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(id: string, status: string) {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/listings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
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
        title="Book Listings"
        description="Moderate marketplace buy/sell/donate listings."
      />
      {error ? <p className="error-text mb-3">{error}</p> : null}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-border bg-sand/40 text-xs uppercase text-moss">
            <tr>
              <th className="px-4 py-3">Listing</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {listings.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-ink-muted">
                  No listings.
                </td>
              </tr>
            ) : (
              listings.map((l) => (
                <tr key={l.id} className="border-b border-border/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold">
                      {l.school} · {l.grade}
                    </p>
                    <p className="text-xs text-ink-muted line-clamp-2">
                      {l.booksDetail}
                    </p>
                    <p className="text-[11px] text-ink-soft">
                      {l._count.views} views · {l._count.messages} messages
                    </p>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{l.type}</td>
                  <td className="px-4 py-3 text-xs font-semibold uppercase text-moss">
                    {l.status}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {l.user.name}
                    <br />
                    {l.user.email}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {l.status === "active" ? (
                      <button
                        type="button"
                        className="btn-secondary text-sm"
                        disabled={busyId === l.id}
                        onClick={() => void setStatus(l.id, "closed")}
                      >
                        Close
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-secondary text-sm"
                        disabled={busyId === l.id}
                        onClick={() => void setStatus(l.id, "active")}
                      >
                        Reopen
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
