"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type LogRow = {
  id: string;
  event: string;
  level: string;
  message: string;
  gateway: string | null;
  createdAt: string;
};

type PaymentRow = {
  id: string;
  amount: number;
  gateway: string;
  status: string;
  failureMessage?: string;
  donation: {
    campaign: { title: string; slug: string; type: string };
  };
};

export default function AdminPaymentLogsPage() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [pending, setPending] = useState<PaymentRow[]>([]);
  const [failed, setFailed] = useState<PaymentRow[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/assist/payment-logs", {
      cache: "no-store",
    });
    if (res.status === 403 || res.status === 401) {
      setForbidden(true);
      return;
    }
    const json = await res.json();
    if (!res.ok) setError(json.error || "Failed");
    else {
      setLogs(json.logs ?? []);
      setPending(json.pending ?? []);
      setFailed(json.failed ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (forbidden) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-ink-muted">Admin access required.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/admin" className="text-sm font-semibold text-wall">
        ← Admin hub
      </Link>
      <h1 className="mt-2 font-display text-3xl font-semibold">
        Payment logs
      </h1>
      <p className="mt-1 text-sm text-ink-muted">
        Pending, failed, and provider event logs across all campaigns.
      </p>
      {error ? <p className="error-text mt-3">{error}</p> : null}

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold">Pending</h2>
        <ul className="mt-3 space-y-2">
          {pending.length === 0 ? (
            <li className="text-sm text-ink-muted">No pending payments.</li>
          ) : (
            pending.map((p) => (
              <li
                key={p.id}
                className="rounded-xl border border-border px-3 py-2 text-sm"
              >
                {p.donation.campaign.type} · {p.gateway} · Rs{" "}
                {p.amount.toLocaleString()} · {p.status}
                <span className="text-ink-muted">
                  {" "}
                  — {p.donation.campaign.title}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold">Failed</h2>
        <ul className="mt-3 space-y-2">
          {failed.length === 0 ? (
            <li className="text-sm text-ink-muted">No failed payments.</li>
          ) : (
            failed.map((p) => (
              <li
                key={p.id}
                className="rounded-xl border border-border px-3 py-2 text-sm"
              >
                {p.gateway} · Rs {p.amount.toLocaleString()}
                {p.failureMessage ? ` — ${p.failureMessage}` : ""}
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold">Event log</h2>
        <ul className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">
          {logs.map((l) => (
            <li
              key={l.id}
              className="rounded-lg border border-border/60 px-3 py-2 text-xs"
            >
              <span className="font-semibold">{l.event}</span>
              {l.gateway ? ` · ${l.gateway}` : ""} · {l.level}
              <p className="text-ink-muted">{l.message}</p>
              <p className="text-ink-soft">
                {new Date(l.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
