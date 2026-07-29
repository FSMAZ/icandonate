"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type PaymentRow = {
  id: string;
  amount: number;
  gateway: string;
  proofUrl: string;
  reference: string;
  status: string;
  donation: {
    donorName: string;
    donorEmail: string;
    campaign: {
      id: string;
      title: string;
      slug: string;
      type: string;
    };
  };
};

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/assist/payments", { cache: "no-store" });
    if (res.status === 403 || res.status === 401) {
      setForbidden(true);
      return;
    }
    const json = await res.json();
    if (!res.ok) setError(json.error || "Failed");
    else setPayments(json.payments ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirm(id: string) {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/assist/payments/${id}/confirm`, {
        method: "POST",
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
        title="Payment Queue"
        description="Confirm bank transfers after reviewing proof."
      />
      {error ? <p className="error-text mb-3">{error}</p> : null}

      <ul className="space-y-3">
        {payments.length === 0 ? (
          <li className="rounded-xl bg-sand/50 px-4 py-3 text-sm text-ink-muted">
            No payments awaiting confirmation.
          </li>
        ) : (
          payments.map((p) => (
            <li
              key={p.id}
              className="rounded-2xl border border-border bg-surface p-4"
            >
              <p className="text-xs font-semibold uppercase text-moss">
                {p.donation.campaign.type} · {p.gateway}
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold">
                <Link
                  href={`/admin/requests/${p.donation.campaign.id}?tab=payments`}
                  className="hover:text-wall"
                >
                  {p.donation.campaign.title}
                </Link>
              </h2>
              <p className="text-sm">
                Rs {p.amount.toLocaleString()} from{" "}
                {p.donation.donorName || "Anonymous"}
                {p.donation.donorEmail ? ` (${p.donation.donorEmail})` : ""}
              </p>
              {p.reference ? (
                <p className="text-xs text-ink-muted">Ref: {p.reference}</p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-start gap-3">
                {p.proofUrl ? (
                  <>
                    {/\.(jpe?g|png|webp|gif)(\?|$)/i.test(p.proofUrl) ||
                    p.proofUrl.includes("/api/uploads/") ? (
                      <a
                        href={p.proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden rounded-xl border border-border"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.proofUrl}
                          alt="Transfer proof"
                          className="max-h-40 max-w-[220px] object-contain bg-sand-deep/40"
                        />
                      </a>
                    ) : null}
                    <a
                      href={p.proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary text-sm"
                    >
                      View proof
                    </a>
                  </>
                ) : null}
                <button
                  type="button"
                  className="btn-primary text-sm"
                  disabled={busyId === p.id}
                  onClick={() => confirm(p.id)}
                >
                  {busyId === p.id ? "Confirming…" : "Confirm payment"}
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
