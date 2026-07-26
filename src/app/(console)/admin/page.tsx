"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Stats = {
  pendingVerification: number;
  pendingPayments: number;
  activeCampaigns: number;
  totalRaised: number;
  campaignsByStatus: Record<string, number>;
};

const SHORTCUTS = [
  { href: "/admin/pending", label: "Pending Requests" },
  { href: "/admin/verification", label: "Verification Queue" },
  { href: "/admin/payments", label: "Payment Queue" },
  { href: "/admin/receipts", label: "Receipts" },
  { href: "/admin/disbursements", label: "Disbursements" },
  { href: "/admin/schools", label: "Schools" },
  { href: "/admin/hospitals", label: "Hospitals" },
  { href: "/admin/books", label: "Book Listings" },
  { href: "/admin/donors", label: "Donors" },
  { href: "/admin/beneficiaries", label: "Beneficiaries" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/audit", label: "Audit Logs" },
  { href: "/admin/volunteers", label: "Volunteers" },
];

export default function AdminDashboardPage() {
  const { status } = useSession();
  const [stats, setStats] = useState<Stats | null>(null);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/admin/assist/stats", { cache: "no-store" });
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        return;
      }
      const json = await res.json();
      if (res.ok) setStats(json.stats);
    }
    if (status === "authenticated") void load();
  }, [status]);

  if (forbidden) {
    return <p className="text-ink-muted">Admin access required.</p>;
  }

  return (
    <main>
      <AdminPageHeader
        title="Dashboard"
        description="Operations hub for verification, payments, and campaigns."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Pending verification",
            value: stats?.pendingVerification ?? "—",
            href: "/admin/pending",
          },
          {
            label: "Payments to confirm",
            value: stats?.pendingPayments ?? "—",
            href: "/admin/payments",
          },
          {
            label: "Active campaigns",
            value: stats?.activeCampaigns ?? "—",
            href: "/admin/approved",
          },
          {
            label: "Total raised (PKR)",
            value: stats ? stats.totalRaised.toLocaleString() : "—",
            href: "/admin/receipts",
          },
        ].map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-2xl border border-border/80 bg-surface p-4 transition hover:border-wall/40"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-moss">
              {card.label}
            </p>
            <p className="mt-2 font-display text-2xl font-semibold text-ink">
              {card.value}
            </p>
          </Link>
        ))}
      </div>

      <h2 className="mt-8 font-display text-lg font-semibold">Quick links</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {SHORTCUTS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-ink transition hover:border-wall/40"
          >
            {s.label}
          </Link>
        ))}
      </div>

      {stats?.campaignsByStatus ? (
        <section className="mt-8 rounded-2xl border border-border p-4">
          <h2 className="font-display text-lg font-semibold">
            Campaigns by status
          </h2>
          <ul className="mt-3 grid gap-1 sm:grid-cols-2 text-sm">
            {Object.entries(stats.campaignsByStatus).map(([k, v]) => (
              <li key={k} className="flex justify-between gap-4">
                <span className="text-ink-muted">{k}</span>
                <span className="font-semibold">{v}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
