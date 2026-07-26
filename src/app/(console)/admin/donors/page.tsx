"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Donor = {
  key: string;
  name: string;
  email: string;
  totalAmount: number;
  giftCount: number;
  lastGiftAt: string;
  campaigns: { id: string; title: string }[];
};

export default function AdminDonorsPage() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/admin/donors", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        setForbidden(true);
        return;
      }
      const json = await res.json();
      if (!res.ok) setError(json.error || "Failed");
      else setDonors(json.donors ?? []);
    }
    void load();
  }, []);

  if (forbidden) {
    return <p className="text-ink-muted">Admin access required.</p>;
  }

  return (
    <main>
      <AdminPageHeader
        title="Donors"
        description="Aggregated from confirmed and partial donations."
      />
      {error ? <p className="error-text mb-3">{error}</p> : null}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-border bg-sand/40 text-xs uppercase text-moss">
            <tr>
              <th className="px-4 py-3">Donor</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Gifts</th>
              <th className="px-4 py-3">Campaigns</th>
            </tr>
          </thead>
          <tbody>
            {donors.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-ink-muted">
                  No donors yet.
                </td>
              </tr>
            ) : (
              donors.map((d) => (
                <tr key={d.key} className="border-b border-border/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{d.name}</p>
                    {d.email ? (
                      <p className="text-xs text-ink-muted">{d.email}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    Rs {d.totalAmount.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{d.giftCount}</td>
                  <td className="px-4 py-3 text-xs">
                    {d.campaigns.slice(0, 3).map((c) => (
                      <Link
                        key={c.id}
                        href={`/admin/requests/${c.id}`}
                        className="mr-2 text-wall underline"
                      >
                        {c.title}
                      </Link>
                    ))}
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
