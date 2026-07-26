"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default function AdminReceiptsPage() {
  const [donationReceipts, setDonationReceipts] = useState<
    {
      id: string;
      receiptNo: string;
      amount: number;
      issuedAt: string;
      donorName: string;
      pdfUrl: string;
      donation: {
        campaignId: string;
        campaign: { id: string; title: string };
      };
    }[]
  >([]);
  const [disbursementReceipts, setDisbursementReceipts] = useState<
    {
      id: string;
      kind: string;
      amount: number;
      pdfUrl: string;
      issuedAt: string;
      campaign: { id: string; title: string };
    }[]
  >([]);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/admin/assist/receipts", {
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        setForbidden(true);
        return;
      }
      const json = await res.json();
      if (!res.ok) setError(json.error || "Failed");
      else {
        setDonationReceipts(json.donationReceipts ?? []);
        setDisbursementReceipts(json.disbursementReceipts ?? []);
      }
    }
    void load();
  }, []);

  if (forbidden) {
    return <p className="text-ink-muted">Admin access required.</p>;
  }

  return (
    <main>
      <AdminPageHeader
        title="Receipts"
        description="Donation receipts and school disbursement receipts."
      />
      {error ? <p className="error-text mb-3">{error}</p> : null}

      <h2 className="font-display text-lg font-semibold">Donation receipts</h2>
      <ul className="mt-3 space-y-2">
        {donationReceipts.length === 0 ? (
          <li className="text-sm text-ink-muted">No donation receipts.</li>
        ) : (
          donationReceipts.map((r) => (
            <li
              key={r.id}
              className="rounded-xl border border-border/70 px-3 py-2 text-sm"
            >
              <p className="font-semibold">
                {r.receiptNo} · Rs {r.amount.toLocaleString()}
              </p>
              <p className="text-xs text-ink-muted">
                {r.donorName} ·{" "}
                <Link
                  href={`/admin/requests/${r.donation.campaignId}`}
                  className="text-wall underline"
                >
                  {r.donation.campaign.title}
                </Link>
              </p>
              {r.pdfUrl ? (
                <a
                  href={r.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-wall underline"
                >
                  Open
                </a>
              ) : null}
            </li>
          ))
        )}
      </ul>

      <h2 className="mt-8 font-display text-lg font-semibold">
        Disbursement receipts
      </h2>
      <ul className="mt-3 space-y-2">
        {disbursementReceipts.length === 0 ? (
          <li className="text-sm text-ink-muted">No disbursement receipts.</li>
        ) : (
          disbursementReceipts.map((r) => (
            <li
              key={r.id}
              className="rounded-xl border border-border/70 px-3 py-2 text-sm"
            >
              <p className="font-semibold">
                {r.kind} · Rs {r.amount.toLocaleString()}
              </p>
              <p className="text-xs text-ink-muted">
                <Link
                  href={`/admin/requests/${r.campaign.id}`}
                  className="text-wall underline"
                >
                  {r.campaign.title}
                </Link>
              </p>
              {r.pdfUrl ? (
                <a
                  href={r.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-wall underline"
                >
                  Open
                </a>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
