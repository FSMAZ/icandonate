"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  InstitutionCascade,
  type InstitutionFilterValue,
} from "@/components/InstitutionCascade";
import { compressImageForUpload } from "@/lib/compress-image";

const STEPS = ["Student", "Fees & proof", "Review"] as const;
const REDIRECT_SECONDS = 5;

const FEE_OPTIONS = [
  { key: "monthlyFee", label: "Monthly fee" },
  { key: "outstandingFee", label: "Outstanding fee" },
  { key: "admissionFee", label: "Admission fee" },
  { key: "examFee", label: "Exam fee" },
] as const;

type FeeKey = (typeof FEE_OPTIONS)[number]["key"];

export default function NewFeeAssistancePage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(REDIRECT_SECONDS);
  const [selectedFees, setSelectedFees] = useState<FeeKey[]>([]);
  const [feeMenuOpen, setFeeMenuOpen] = useState(false);
  const [place, setPlace] = useState<InstitutionFilterValue>({
    town: "",
    areaId: "",
    institutionType: "SCHOOL",
    ownership: "",
    schoolId: "",
    grade: "",
  });
  const [form, setForm] = useState({
    studentName: "",
    fatherName: "",
    guardianName: "",
    guardianPhone: "",
    guardianCnic: "",
    institutionName: "",
    monthlyFee: "",
    outstandingFee: "",
    admissionFee: "",
    examFee: "",
    reason: "",
    schoolContact: "",
    principalContact: "",
    zakatEligible: true,
    feeVoucherUrl: "",
    resultCardUrl: "",
  });

  useEffect(() => {
    let cancelled = false;
    async function loadPlace() {
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || cancelled) return;
        const area = json.primaryArea as
          | { id: string; town?: string | null }
          | null
          | undefined;
        if (area?.id) {
          setPlace((p) => ({
            ...p,
            areaId: area.id,
            town: area.town || p.town,
          }));
        }
      } catch {
        /* ignore */
      }
    }
    void loadPlace();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!success) return;
    setCountdown(REDIRECT_SECONDS);
    const tick = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          window.clearInterval(tick);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    const go = window.setTimeout(() => {
      router.push("/assist/fee?submitted=1");
    }, REDIRECT_SECONDS * 1000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(go);
    };
  }, [success, router]);

  const goal = useMemo(() => {
    return selectedFees.reduce((sum, key) => {
      return sum + (Number(form[key]) || 0);
    }, 0);
  }, [form, selectedFees]);

  function setField(key: keyof typeof form, value: string | boolean) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleFee(key: FeeKey) {
    setSelectedFees((prev) => {
      if (prev.includes(key)) {
        setField(key, "");
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  }

  function validateStep(): string | null {
    if (step === 0) {
      if (!form.studentName.trim()) return "Student name is required";
      if (!form.fatherName.trim()) return "Father name is required";
      if (!form.guardianName.trim()) return "Guardian name is required";
      if (!form.guardianCnic.trim()) return "Guardian CNIC is required";
      if (!/^\d{5}-\d{7}-\d$/.test(form.guardianCnic.trim())) {
        return "CNIC format: 12345-1234567-1";
      }
      if (!form.guardianPhone.trim()) return "Guardian phone is required";
      if (!form.institutionName.trim() && !place.schoolId) {
        return "Select an institution or enter its name";
      }
      if (!form.schoolContact.trim()) return "School contact is required";
    }
    if (step === 1) {
      if (selectedFees.length === 0) {
        return "Select at least one fee type";
      }
      for (const key of selectedFees) {
        const label = FEE_OPTIONS.find((o) => o.key === key)?.label || key;
        if (!(Number(form[key]) > 0)) {
          return `Enter amount for ${label}`;
        }
      }
      if (goal < 500) return "Total request must be at least Rs 500";
      if (!form.reason.trim() || form.reason.trim().length < 10) {
        return "Please explain the reason (at least 10 characters)";
      }
      if (!form.feeVoucherUrl.trim()) {
        return "Upload the fee voucher image";
      }
      if (!form.resultCardUrl.trim()) {
        return "Upload the result card image";
      }
    }
    return null;
  }

  function next() {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function onSubmit() {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const documents = [
        {
          kind: "FEE_VOUCHER",
          label: "Fee voucher",
          url: form.feeVoucherUrl.trim(),
        },
        {
          kind: "RESULT_CARD",
          label: "Result card",
          url: form.resultCardUrl.trim(),
        },
      ];

      const amount = (key: FeeKey) =>
        selectedFees.includes(key) ? Number(form[key]) || 0 : 0;

      const res = await fetch("/api/assist/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "EDUCATION_FEES",
          studentName: form.studentName,
          fatherName: form.fatherName,
          guardianName: form.guardianName,
          guardianPhone: form.guardianPhone,
          guardianCnic: form.guardianCnic,
          institutionName: form.institutionName || "Selected institution",
          classGrade: place.grade || "",
          board: "",
          monthlyFee: amount("monthlyFee"),
          outstandingFee: amount("outstandingFee"),
          admissionFee: amount("admissionFee"),
          examFee: amount("examFee"),
          reason: form.reason,
          familyIncome: 0,
          schoolContact: form.schoolContact,
          principalContact: form.principalContact,
          schoolId: place.schoolId || null,
          areaId: place.areaId || null,
          zakatEligible: form.zakatEligible,
          documents,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create request");

      const campaignId = json.campaign?.id || json.case?.id;
      if (!campaignId) throw new Error("Request created but id missing");

      const submitRes = await fetch(`/api/assist/cases/${campaignId}/submit`, {
        method: "POST",
      });
      const submitJson = await submitRes.json().catch(() => ({}));
      if (!submitRes.ok) {
        throw new Error(
          submitJson.error ||
            "Request saved but could not submit for review. Try again from Assist.",
        );
      }
      setSuccess(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full rounded-2xl border border-moss/30 bg-surface px-6 py-10 text-center shadow-[0_24px_50px_-36px_rgba(101,67,33,0.45)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-moss/15 text-2xl font-bold text-moss">
            ✓
          </div>
          <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-moss">
            Submitted
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">
            Request sent to admin
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Your fee assistance request has been sent for admin review. It will
            appear publicly only after approval. You can track the status on the
            next page.
          </p>
          <p className="mt-6 text-sm font-semibold text-wall">
            Redirecting in {countdown}s…
          </p>
          <div className="mx-auto mt-3 h-1.5 w-40 overflow-hidden rounded-full bg-sand-deep">
            <div
              className="h-full rounded-full bg-moss transition-all duration-1000 ease-linear"
              style={{
                width: `${((REDIRECT_SECONDS - countdown) / REDIRECT_SECONDS) * 100}%`,
              }}
            />
          </div>
          <button
            type="button"
            className="btn-primary mt-6 inline-flex"
            onClick={() => router.push("/assist/fee?submitted=1")}
          >
            View status now
          </button>
        </div>
      </main>
    );
  }

  const selectedLabels = FEE_OPTIONS.filter((o) =>
    selectedFees.includes(o.key),
  ).map((o) => o.label);

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/assist/fee" className="text-sm font-semibold text-wall">
        ← Fee campaigns
      </Link>
      <h1 className="mt-3 font-display text-3xl font-semibold text-ink">
        Education fee assistance
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        Short form. Admin checks documents before anything goes public.
        Donations are paid directly to the school.
      </p>

      <ol className="mt-6 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              i === step
                ? "border-wall bg-wall text-sand"
                : i < step
                  ? "border-moss/30 bg-moss/20 text-moss"
                  : "border-border bg-sand text-ink-muted"
            }`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      <div className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-5">
        {step === 0 ? (
          <>
            <Field
              label="Student name"
              value={form.studentName}
              onChange={(v) => setField("studentName", v)}
              required
            />
            <Field
              label="Father name"
              value={form.fatherName}
              onChange={(v) => setField("fatherName", v)}
              required
            />
            <Field
              label="Guardian"
              value={form.guardianName}
              onChange={(v) => setField("guardianName", v)}
              required
            />
            <Field
              label="Guardian CNIC"
              value={form.guardianCnic}
              onChange={(v) => setField("guardianCnic", v)}
              placeholder="12345-1234567-1"
              required
            />
            <Field
              label="Guardian phone"
              value={form.guardianPhone}
              onChange={(v) => setField("guardianPhone", v)}
              required
            />
            <div>
              <p className="label-text mb-2">Institution</p>
              <InstitutionCascade
                mode="form"
                value={place}
                onChange={setPlace}
              />
            </div>
            <Field
              label="Institution name (if not listed)"
              value={form.institutionName}
              onChange={(v) => setField("institutionName", v)}
            />
            <Field
              label="School contact"
              value={form.schoolContact}
              onChange={(v) => setField("schoolContact", v)}
              required
            />
            <Field
              label="Principal contact (optional)"
              value={form.principalContact}
              onChange={(v) => setField("principalContact", v)}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <div className="relative">
              <p className="label-text mb-1.5">
                Fee types needed <span aria-hidden>*</span>
              </p>
              <p className="mb-2 text-xs text-ink-soft">
                Choose one or more. Amount fields appear after you select.
              </p>
              <button
                type="button"
                className="input flex w-full items-center justify-between text-left"
                onClick={() => setFeeMenuOpen((o) => !o)}
                aria-expanded={feeMenuOpen}
              >
                <span
                  className={
                    selectedLabels.length ? "text-ink" : "text-ink-soft"
                  }
                >
                  {selectedLabels.length
                    ? selectedLabels.join(", ")
                    : "Select fee types…"}
                </span>
                <span className="text-ink-muted">
                  {feeMenuOpen ? "▴" : "▾"}
                </span>
              </button>
              {feeMenuOpen ? (
                <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
                  {FEE_OPTIONS.map((opt) => {
                    const checked = selectedFees.includes(opt.key);
                    return (
                      <li key={opt.key}>
                        <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-sand/60">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFee(opt.key)}
                          />
                          {opt.label}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>

            {selectedFees.map((key) => {
              const opt = FEE_OPTIONS.find((o) => o.key === key)!;
              return (
                <Field
                  key={key}
                  label={`${opt.label} (PKR)`}
                  type="number"
                  value={form[key]}
                  onChange={(v) => setField(key, v)}
                  required
                />
              );
            })}

            {selectedFees.length > 0 ? (
              <p className="rounded-lg border border-border bg-sand/70 px-3 py-2 text-sm">
                Request total: <strong>Rs {goal.toLocaleString()}</strong>
              </p>
            ) : null}

            <label className="flex flex-col gap-1 text-sm">
              <span className="label-text">Reason for assistance *</span>
              <textarea
                className="input min-h-[96px]"
                value={form.reason}
                onChange={(e) => setField("reason", e.target.value)}
                placeholder="Short note on why help is needed"
                required
              />
            </label>

            <ImageProofField
              label="Fee voucher image *"
              hint="Clear photo of the fee voucher / challan. Admin reviews this."
              value={form.feeVoucherUrl}
              onChange={(v) => setField("feeVoucherUrl", v)}
            />
            <ImageProofField
              label="Result card image *"
              hint="Latest result card / marksheet. Admin reviews this."
              value={form.resultCardUrl}
              onChange={(v) => setField("resultCardUrl", v)}
            />

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.zakatEligible}
                onChange={(e) => setField("zakatEligible", e.target.checked)}
              />
              Mark as zakat-eligible
            </label>
          </>
        ) : null}

        {step === 2 ? (
          <div className="space-y-3 text-sm">
            <p>
              <strong>{form.studentName}</strong>
              {place.grade ? ` · ${place.grade}` : ""}
              {" · "}
              {form.institutionName || "Selected school"}
            </p>
            <p>
              Request total: <strong>Rs {goal.toLocaleString()}</strong>
            </p>
            <ul className="list-inside list-disc text-ink-muted">
              {selectedFees.map((key) => {
                const opt = FEE_OPTIONS.find((o) => o.key === key)!;
                return (
                  <li key={key}>
                    {opt.label}: Rs {(Number(form[key]) || 0).toLocaleString()}
                  </li>
                );
              })}
            </ul>
            <p className="text-ink-muted">
              Guardian: {form.guardianName} · {form.guardianPhone}
            </p>
            <p className="rounded-lg border border-moss/25 bg-moss/10 px-3 py-2 text-moss">
              Uploaded images go to the admin verification panel. Your request
              stays private until an admin approves it.
            </p>
            <ul className="list-inside list-disc text-ink-muted">
              <li>Fee voucher attached</li>
              <li>Result card attached</li>
            </ul>
          </div>
        ) : null}

        {error ? (
          <p className="error-text" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2 pt-2">
          {step > 0 ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setError("");
                setFeeMenuOpen(false);
                setStep((s) => Math.max(0, s - 1));
              }}
            >
              Back
            </button>
          ) : null}
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setFeeMenuOpen(false);
                next();
              }}
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              disabled={submitting}
              onClick={() => void onSubmit()}
            >
              {submitting ? "Submitting…" : "Submit for verification"}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="label-text">
        {label}
        {required ? " *" : ""}
      </span>
      <input
        className="input"
        type={type}
        value={value}
        placeholder={placeholder}
        required={required}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function ImageProofField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [fileError, setFileError] = useState("");
  const [fileName, setFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");

  async function onFile(file: File | null) {
    setFileError("");
    setFileName("");
    setProgress("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFileError("Please choose an image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFileError("Image must be under 8 MB");
      return;
    }
    setUploading(true);
    try {
      setProgress("Compressing…");
      const compressed = await compressImageForUpload(file);
      setProgress("Uploading…");
      const body = new FormData();
      body.append("file", compressed);
      const res = await fetch("/api/uploads", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      setFileName(file.name);
      setProgress("");
      onChange(json.url as string);
    } catch (e) {
      setFileError(e instanceof Error ? e.message : "Upload failed");
      onChange("");
    } finally {
      setUploading(false);
      setProgress("");
    }
  }

  const previewSrc =
    value.startsWith("data:") || value.startsWith("/api/uploads/")
      ? value
      : value.startsWith("http")
        ? value
        : "";

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <span className="label-text">{label}</span>
      <p className="text-xs text-ink-soft">{hint}</p>
      <input
        type="file"
        accept="image/*"
        disabled={uploading}
        className="input file:mr-3 file:rounded-lg file:border-0 file:bg-sand-deep file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-ink"
        onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
      />
      {uploading ? (
        <p className="text-xs font-medium text-wall">
          {progress || "Working…"}
        </p>
      ) : null}
      {fileName && !uploading ? (
        <p className="text-xs text-moss">Ready: {fileName}</p>
      ) : null}
      {value && !uploading ? (
        <p className="text-xs text-ink-muted">Saved for admin review</p>
      ) : null}
      {previewSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewSrc}
          alt=""
          className="mt-1 max-h-40 w-auto rounded-xl border border-border object-contain"
        />
      ) : null}
      {fileError ? <span className="error-text">{fileError}</span> : null}
    </div>
  );
}
