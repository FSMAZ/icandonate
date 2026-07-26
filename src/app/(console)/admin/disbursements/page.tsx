"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Row = {
  id: string;
  type: string;
  title: string;
  slug: string;
  raisedAmount: number;
  status: string;
  /** From assistance plugin - drives UI without hardcoding CampaignType */
  disbursementUi?: "school" | "medical_payee";
  school?: { name: string } | null;
  hospital?: { name: string } | null;
  beneficiary?: { fullName: string } | null;
  disbursement?: {
    status: string;
    receiptUrl?: string;
    transferRef?: string;
  } | null;
  medicalDisbursement?: {
    status: string;
    payeeType?: string;
    payeeName?: string;
    transferRef?: string;
    completionDocs?: { kind: string; url: string; label?: string }[] | null;
  } | null;
};

const COMPLETION_KINDS = [
  { kind: "INVOICE", label: "Invoice" },
  { kind: "MEDICINE_BILL", label: "Medicine bill" },
  { kind: "HOSPITAL_BILL", label: "Hospital bill" },
  { kind: "DISCHARGE_SUMMARY", label: "Discharge summary" },
  { kind: "TREATMENT_REPORT", label: "Treatment report" },
];

export default function AdminDisbursementsPage() {
  const [campaigns, setCampaigns] = useState<Row[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptUrls, setReceiptUrls] = useState<Record<string, string>>({});
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [payeeTypes, setPayeeTypes] = useState<Record<string, string>>({});
  const [medDocs, setMedDocs] = useState<
    Record<string, Record<string, string>>
  >({});

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/assist/disbursements", {
      cache: "no-store",
    });
    if (res.status === 403 || res.status === 401) {
      setForbidden(true);
      return;
    }
    const json = await res.json();
    if (!res.ok) setError(json.error || "Failed");
    else setCampaigns(json.campaigns ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function sendPayout(
    id: string,
    disbursementUi: Row["disbursementUi"],
  ) {
    setBusyId(id);
    setError("");
    try {
      const body =
        disbursementUi === "medical_payee"
          ? {
              transferRef: refs[id] || "",
              payeeType: payeeTypes[id] || "HOSPITAL",
            }
          : { transferRef: refs[id] || "" };
      const res = await fetch(`/api/admin/assist/disbursements/${id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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

  async function uploadReceipt(
    id: string,
    disbursementUi: Row["disbursementUi"],
  ) {
    setBusyId(id);
    setError("");
    try {
      if (disbursementUi === "medical_payee") {
        const docs = COMPLETION_KINDS.map((k) => ({
          kind: k.kind,
          label: k.label,
          url: medDocs[id]?.[k.kind]?.trim() || "",
        })).filter((d) => d.url);
        const res = await fetch(`/api/admin/assist/disbursements/${id}/receipt`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documents: docs }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed");
      } else {
        const receiptUrl = receiptUrls[id]?.trim();
        if (!receiptUrl) throw new Error("Receipt URL required");
        const res = await fetch(`/api/admin/assist/disbursements/${id}/receipt`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ receiptUrl }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed");
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusyId(null);
    }
  }

  if (forbidden) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-ink-muted">Admin access required.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link href="/admin" className="text-sm font-semibold text-wall">
        ← Admin hub
      </Link>
      <h1 className="mt-2 font-display text-3xl font-semibold">
        Provider disbursements
      </h1>
      <p className="mt-1 text-sm text-ink-muted">
        Pay schools, hospitals, or pharmacies - never students or patients.
        Uploading verified receipts/docs completes the campaign.
      </p>
      {error ? <p className="error-text mt-3">{error}</p> : null}

      <ul className="mt-6 space-y-4">
        {campaigns.length === 0 ? (
          <li className="rounded-xl bg-sand/50 px-4 py-3 text-sm text-ink-muted">
            No funded campaigns awaiting provider payout.
          </li>
        ) : (
          campaigns.map((c) => {
            const isMedicalPayee = c.disbursementUi === "medical_payee";
            const d = isMedicalPayee ? c.medicalDisbursement : c.disbursement;
            const sent = Boolean(
              d?.status &&
                d.status !== "PENDING" &&
                d.status !== "COMPLETED",
            );
            const completed = d?.status === "COMPLETED";
            const payee = isMedicalPayee
              ? c.medicalDisbursement?.payeeName ||
                c.hospital?.name ||
                "Hospital / pharmacy"
              : c.school?.name || "School";

            return (
              <li
                key={c.id}
                className="rounded-2xl border border-border bg-surface p-4"
              >
                <p className="text-xs font-semibold uppercase text-moss">
                  {c.type} · {c.status}
                  {d ? ` · ${d.status}` : ""}
                </p>
                <h2 className="mt-1 font-display text-lg font-semibold">
                  {c.title}
                </h2>
                <p className="text-sm text-ink-muted">
                  {c.beneficiary?.fullName ?? "Beneficiary"} · {payee} · Raised
                  Rs {c.raisedAmount.toLocaleString()}
                </p>
                <Link
                  href={`/assist/c/${c.slug}`}
                  className="text-sm text-wall underline"
                >
                  View campaign
                </Link>

                {!completed ? (
                  <div className="mt-3 space-y-2">
                    {!sent ? (
                      <>
                        {isMedicalPayee ? (
                          <select
                            className="input text-sm"
                            value={payeeTypes[c.id] || "HOSPITAL"}
                            onChange={(e) =>
                              setPayeeTypes((p) => ({
                                ...p,
                                [c.id]: e.target.value,
                              }))
                            }
                          >
                            <option value="HOSPITAL">Hospital</option>
                            <option value="PHARMACY">Pharmacy</option>
                          </select>
                        ) : null}
                        <input
                          className="input text-sm"
                          placeholder="Transfer reference"
                          value={refs[c.id] || ""}
                          onChange={(e) =>
                            setRefs((r) => ({ ...r, [c.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn-primary text-sm"
                          disabled={busyId === c.id}
                          onClick={() =>
                            void sendPayout(c.id, c.disbursementUi)
                          }
                        >
                          {isMedicalPayee
                            ? "Mark paid to hospital/pharmacy"
                            : "Mark paid to school"}
                        </button>
                      </>
                    ) : isMedicalPayee ? (
                      <>
                        <p className="text-xs text-ink-muted">
                          Upload invoices, bills, discharge summary, and/or
                          treatment report (need a bill + outcome doc).
                        </p>
                        {COMPLETION_KINDS.map((k) => (
                          <input
                            key={k.kind}
                            className="input text-sm"
                            type="url"
                            placeholder={`${k.label} URL`}
                            value={medDocs[c.id]?.[k.kind] || ""}
                            onChange={(e) =>
                              setMedDocs((m) => ({
                                ...m,
                                [c.id]: {
                                  ...(m[c.id] || {}),
                                  [k.kind]: e.target.value,
                                },
                              }))
                            }
                          />
                        ))}
                        <button
                          type="button"
                          className="btn-primary text-sm"
                          disabled={busyId === c.id}
                          onClick={() =>
                            void uploadReceipt(c.id, c.disbursementUi)
                          }
                        >
                          Upload docs & complete campaign
                        </button>
                      </>
                    ) : (
                      <>
                        <input
                          className="input text-sm"
                          type="url"
                          placeholder="School receipt URL"
                          value={receiptUrls[c.id] || ""}
                          onChange={(e) =>
                            setReceiptUrls((r) => ({
                              ...r,
                              [c.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn-primary text-sm"
                          disabled={busyId === c.id}
                          onClick={() =>
                            void uploadReceipt(c.id, c.disbursementUi)
                          }
                        >
                          Upload receipt & complete campaign
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-moss">Completed</p>
                )}
              </li>
            );
          })
        )}
      </ul>
    </main>
  );
}
