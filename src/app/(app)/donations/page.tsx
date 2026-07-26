"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type DonationRow = {
  id: string;
  amount: number;
  amountPaid: number;
  status: string;
  frequency: string;
  isAnonymous: boolean;
  isCorporate: boolean;
  organizationName: string;
  createdAt: string;
  campaign: { title: string; slug: string; type: string };
  payments: {
    id: string;
    gateway: string;
    status: string;
    amount: number;
  }[];
  receipts: {
    id: string;
    kind: string;
    receiptNo: string;
  }[];
};

export default function DonorHistoryPage() {
  const [donations, setDonations] = useState<DonationRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/assist/donations/history", {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed");
        setDonations(json.donations ?? []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-semibold">My donations</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Transaction history, receipts, and tax receipts across all campaigns.
      </p>

      {loading ? (
        <p className="mt-6 text-sm text-ink-muted">Loading…</p>
      ) : error ? (
        <p className="error-text mt-6">
          {error}{" "}
          <Link href="/login" className="underline">
            Sign in
          </Link>
        </p>
      ) : donations.length === 0 ? (
        <p className="mt-6 text-sm text-ink-muted">No donations yet.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {donations.map((d) => (
            <li
              key={d.id}
              className="rounded-2xl border border-border bg-surface p-4"
            >
              <p className="text-xs font-semibold uppercase text-moss">
                {d.campaign.type} · {d.frequency}
                {d.isCorporate ? " · Corporate" : ""}
                {d.isAnonymous ? " · Anonymous" : ""}
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold">
                <Link
                  href={`/assist/c/${d.campaign.slug}`}
                  className="hover:underline"
                >
                  {d.campaign.title}
                </Link>
              </h2>
              <p className="text-sm">
                Rs {d.amountPaid.toLocaleString()} / {d.amount.toLocaleString()}{" "}
                · {d.status}
              </p>
              {d.receipts.length > 0 ? (
                <ul className="mt-2 space-y-1 text-sm">
                  {d.receipts.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`/api/assist/receipts/${r.id}`}
                        className="text-wall underline"
                        target="_blank"
                      >
                        {r.kind === "TAX" ? "Tax receipt" : "Receipt"}{" "}
                        {r.receiptNo}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
