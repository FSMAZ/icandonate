"use client";

import { useEffect, useState } from "react";
import {
  StatusBanner,
  SuccessState,
} from "@/components/ui/StatePanel";

type Props = {
  campaignId: string;
  open: boolean;
  allowAnonymous: boolean;
  allowRecurring: boolean;
  zakatEligible: boolean;
  sadaqahEligible: boolean;
  remainingAmount: number;
  oneShot?: boolean;
};

export function CampaignDonate({
  campaignId,
  open,
  allowAnonymous,
  allowRecurring,
  zakatEligible,
  sadaqahEligible,
  remainingAmount,
  oneShot = false,
}: Props) {
  const [amount, setAmount] = useState(
    oneShot && remainingAmount > 0 ? String(remainingAmount) : "1000",
  );
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isCorporate, setIsCorporate] = useState(false);
  const [organizationName, setOrganizationName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [isZakat, setIsZakat] = useState(false);
  const [frequency, setFrequency] = useState("ONE_TIME");
  const [gateway, setGateway] = useState("BANK_TRANSFER");
  const [gateways, setGateways] = useState<{ gateway: string }[]>([]);
  const [proofUrl, setProofUrl] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState("");
  const [reference, setReference] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [checkoutUrl, setCheckoutUrl] = useState("");
  const [instructions, setInstructions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (oneShot && remainingAmount > 0) {
      setAmount(String(remainingAmount));
    }
  }, [oneShot, remainingAmount]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await fetch("/api/assist/donations", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!cancelled && res.ok) setGateways(json.gateways ?? []);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!proofFile) {
      setProofPreview("");
      return;
    }
    const url = URL.createObjectURL(proofFile);
    setProofPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  async function startDonate(e: React.FormEvent) {
    e.preventDefault();
    if (!open) return;
    setBusy(true);
    setError("");
    try {
      const donateAmount = oneShot ? remainingAmount : Number(amount);
      const res = await fetch("/api/assist/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          amount: donateAmount,
          donorName: isAnonymous
            ? "Anonymous"
            : isCorporate
              ? organizationName
              : donorName,
          donorEmail,
          isAnonymous,
          isCorporate: isCorporate && !isAnonymous,
          organizationName: isCorporate ? organizationName : undefined,
          taxId: isCorporate ? taxId : undefined,
          isZakat: zakatEligible ? isZakat : false,
          isSadaqah: sadaqahEligible ? !isZakat : true,
          frequency: allowRecurring && !oneShot ? frequency : "ONE_TIME",
          gateway,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setPaymentId(json.payment.id);
      setCheckoutUrl(
        json.intent?.checkoutUrl || json.payment?.checkoutUrl || "",
      );
      setInstructions(json.intent?.instructions?.lines ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function submitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentId) return;
    if (!proofFile && !proofUrl.trim()) {
      setError("Upload a screenshot or paste a proof URL");
      return;
    }
    setBusy(true);
    setError("");
    try {
      let res: Response;
      if (proofFile) {
        const form = new FormData();
        form.set("file", proofFile);
        if (reference.trim()) form.set("reference", reference.trim());
        res = await fetch(`/api/assist/payments/${paymentId}/proof`, {
          method: "POST",
          body: form,
        });
      } else {
        res = await fetch(`/api/assist/payments/${paymentId}/proof`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ proofUrl: proofUrl.trim(), reference }),
        });
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <section
        id="donate"
        className="rounded-2xl border border-border bg-sand/40 p-5"
      >
        <h2 className="font-display text-xl font-semibold">Donate</h2>
        <p className="mt-2 text-sm text-ink-muted">
          This request is not currently accepting donations.
        </p>
      </section>
    );
  }

  if (done) {
    return (
      <section id="donate" className="motion-scale-in">
        <SuccessState
          title="Thank you for giving"
          description="Your payment proof was submitted. An admin will confirm it shortly, then we email your receipt."
          actions={[
            { label: "Share this request", href: "#share", variant: "secondary" },
          ]}
        />
      </section>
    );
  }

  return (
    <section
      id="donate"
      className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
    >
      <h2 className="font-display text-xl font-semibold">Donate</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {oneShot
          ? `One-shot cover: Rs ${remainingAmount.toLocaleString()}`
          : `Remaining: Rs ${remainingAmount.toLocaleString()}`}
      </p>
      {error ? (
        <div className="mt-3">
          <StatusBanner tone="error">{error}</StatusBanner>
        </div>
      ) : null}

      {!paymentId ? (
        <form onSubmit={startDonate} className="mt-4 space-y-3">
          {oneShot ? (
            <div className="rounded-xl border border-border bg-sand-deep/40 px-3 py-2.5 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                Amount (PKR)
              </p>
              <p className="mt-0.5 font-display text-xl font-semibold text-wall">
                Rs {remainingAmount.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Full remaining amount - partial gifts are not used for this
                request.
              </p>
            </div>
          ) : (
            <label className="block text-xs font-semibold text-ink-muted">
              Amount (PKR)
              <input
                className="input mt-1 w-full"
                type="number"
                min={100}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
          )}
          {allowAnonymous ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
              />
              Donate anonymously
            </label>
          ) : null}
          {!isAnonymous ? (
            <>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={isCorporate}
                  onChange={(e) => setIsCorporate(e.target.checked)}
                />
                Corporate / organization
              </label>
              {isCorporate ? (
                <>
                  <input
                    className="input w-full"
                    placeholder="Organization name"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    required
                  />
                  <input
                    className="input w-full"
                    placeholder="Tax ID (optional)"
                    value={taxId}
                    onChange={(e) => setTaxId(e.target.value)}
                  />
                </>
              ) : (
                <input
                  className="input w-full"
                  placeholder="Your name"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  required
                />
              )}
            </>
          ) : null}
          <input
            className="input w-full"
            type="email"
            placeholder="Email for receipt"
            value={donorEmail}
            onChange={(e) => setDonorEmail(e.target.value)}
            required
          />
          {zakatEligible ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isZakat}
                onChange={(e) => setIsZakat(e.target.checked)}
              />
              Count as Zakat
            </label>
          ) : null}
          {allowRecurring && !oneShot ? (
            <label className="block text-xs font-semibold text-ink-muted">
              Frequency
              <select
                className="input mt-1 w-full"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
              >
                <option value="ONE_TIME">One-time</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </label>
          ) : null}
          <label className="block text-xs font-semibold text-ink-muted">
            Payment method
            <select
              className="input mt-1 w-full"
              value={gateway}
              onChange={(e) => setGateway(e.target.value)}
            >
              {(gateways.length
                ? gateways
                : [{ gateway: "BANK_TRANSFER" }]
              ).map((g) => (
                <option key={g.gateway} value={g.gateway}>
                  {g.gateway.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="btn-primary w-full justify-center"
            disabled={busy || remainingAmount <= 0}
          >
            {busy
              ? "Starting…"
              : oneShot
                ? "Continue to pay full amount"
                : "Continue to pay"}
          </button>
        </form>
      ) : (
        <div className="mt-4 space-y-3">
          {checkoutUrl ? (
            <a
              href={checkoutUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-primary inline-flex w-full justify-center"
            >
              Open checkout
            </a>
          ) : null}
          {instructions.length ? (
            <ul className="list-inside list-disc text-sm text-ink-muted">
              {instructions.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : null}
          <form onSubmit={submitProof} className="space-y-3">
            <input
              className="input w-full"
              placeholder="Payment reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
            <label className="block text-xs font-semibold text-ink-muted">
              Transfer screenshot
              <input
                className="input mt-1 w-full cursor-pointer file:mr-3 file:rounded-lg file:border-0 file:bg-sand file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-wall"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setProofFile(file);
                  if (file) setProofUrl("");
                }}
              />
            </label>
            {proofPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={proofPreview}
                alt="Proof preview"
                className="max-h-48 w-full rounded-xl border border-border object-contain bg-sand-deep/40"
              />
            ) : null}
            <p className="text-center text-[11px] text-ink-soft">or</p>
            <input
              className="input w-full"
              placeholder="Proof URL (optional if screenshot uploaded)"
              value={proofUrl}
              onChange={(e) => {
                setProofUrl(e.target.value);
                if (e.target.value.trim()) setProofFile(null);
              }}
              disabled={Boolean(proofFile)}
            />
            <p className="text-xs text-ink-muted">
              After transfer, upload a screenshot so an admin can confirm.
            </p>
            <button
              type="submit"
              className="btn-primary w-full justify-center"
              disabled={busy}
            >
              {busy ? "Submitting…" : "Submit proof"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
