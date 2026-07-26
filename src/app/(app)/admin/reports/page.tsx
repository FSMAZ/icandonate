"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Reports = {
  pendingVerification: number;
  pendingPayments: number;
  activeCampaigns: number;
  totalRaised: number;
  campaignsByStatus: Record<string, number>;
  campaignsByType: Record<string, number>;
  listingsActive: number;
  schoolsPending: number;
  activeHospitals: number;
};

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Reports | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/admin/reports", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        setForbidden(true);
        return;
      }
      const json = await res.json();
      if (!res.ok) setError(json.error || "Failed");
      else setReports(json.reports);
    }
    void load();
  }, []);

  if (forbidden) {
    return <p className="text-ink-muted">Admin access required.</p>;
  }

  return (
    <main>
      <AdminPageHeader
        title="Reports"
        description="Operational snapshot across campaigns, payments, and institutions."
      />
      {error ? <p className="error-text mb-3">{error}</p> : null}
      {!reports ? (
        <p className="text-sm text-ink-muted">Loading…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Pending verification",
                value: reports.pendingVerification,
                href: "/admin/pending",
              },
              {
                label: "Payments to confirm",
                value: reports.pendingPayments,
                href: "/admin/payments",
              },
              {
                label: "Active campaigns",
                value: reports.activeCampaigns,
                href: "/admin/approved",
              },
              {
                label: "Total raised (PKR)",
                value: reports.totalRaised.toLocaleString(),
                href: "/admin/receipts",
              },
            ].map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className="rounded-2xl border border-border bg-surface p-4 hover:border-wall/40"
              >
                <p className="text-xs font-semibold uppercase text-moss">
                  {card.label}
                </p>
                <p className="mt-2 font-display text-2xl font-semibold">
                  {card.value}
                </p>
              </Link>
            ))}
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <section className="rounded-2xl border border-border p-4">
              <h2 className="font-display text-lg font-semibold">By status</h2>
              <ul className="mt-3 space-y-1 text-sm">
                {Object.entries(reports.campaignsByStatus || {}).map(
                  ([k, v]) => (
                    <li key={k} className="flex justify-between">
                      <span className="text-ink-muted">{k}</span>
                      <span className="font-semibold">{v}</span>
                    </li>
                  ),
                )}
              </ul>
            </section>
            <section className="rounded-2xl border border-border p-4">
              <h2 className="font-display text-lg font-semibold">By type</h2>
              <ul className="mt-3 space-y-1 text-sm">
                {Object.entries(reports.campaignsByType || {}).map(([k, v]) => (
                  <li key={k} className="flex justify-between">
                    <span className="text-ink-muted">{k}</span>
                    <span className="font-semibold">{v}</span>
                  </li>
                ))}
              </ul>
              <ul className="mt-4 space-y-1 border-t border-border pt-3 text-sm">
                <li className="flex justify-between">
                  <span className="text-ink-muted">Active book listings</span>
                  <span className="font-semibold">{reports.listingsActive}</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-ink-muted">Schools pending</span>
                  <span className="font-semibold">{reports.schoolsPending}</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-ink-muted">Active hospitals</span>
                  <span className="font-semibold">
                    {reports.activeHospitals}
                  </span>
                </li>
              </ul>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
