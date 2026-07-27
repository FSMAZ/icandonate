"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  InstitutionCascade,
  type InstitutionFilterValue,
} from "@/components/InstitutionCascade";

const STEPS = ["Student", "Fees & proof", "Review"] as const;

export default function NewFeeAssistancePage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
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
    classGrade: "",
    board: "",
    monthlyFee: "",
    outstandingFee: "",
    admissionFee: "0",
    examFee: "0",
    reason: "",
    familyIncome: "",
    schoolContact: "",
    principalContact: "",
    locationNote: "",
    zakatEligible: true,
    feeVoucherUrl: "",
    resultCardUrl: "",
    incomeProofUrl: "",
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

  const goal = useMemo(() => {
    return (
      (Number(form.outstandingFee) || 0) +
      (Number(form.admissionFee) || 0) +
      (Number(form.examFee) || 0)
    );
  }, [form.outstandingFee, form.admissionFee, form.examFee]);

  function setField(key: keyof typeof form, value: string | boolean) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validateStep(): string | null {
    if (step === 0) {
      if (!form.studentName.trim()) return "Student name is required";
      if (!form.fatherName.trim()) return "Father name is required";
      if (!form.guardianName.trim()) return "Guardian name is required";
      if (!form.guardianCnic.trim()) return "Guardian CNIC is required";
      if (!form.guardianPhone.trim()) return "Guardian phone is required";
      if (!form.classGrade.trim() && !place.grade) {
        return "Class / grade is required";
      }
      if (!form.board.trim()) return "Board is required";
      if (!form.institutionName.trim() && !place.schoolId) {
        return "Select an institution or enter its name";
      }
      if (!form.schoolContact.trim()) return "School contact is required";
    }
    if (step === 1) {
      if (goal < 500) return "Total request must be at least Rs 500";
      if (!form.reason.trim() || form.reason.trim().length < 20) {
        return "Please explain the reason (at least 20 characters)";
      }
      if (form.familyIncome === "") return "Family income is required";
      if (!form.feeVoucherUrl.trim()) {
        return "Upload the fee voucher image";
      }
      if (!form.resultCardUrl.trim()) {
        return "Upload the result card image";
      }
      try {
        new URL(form.feeVoucherUrl);
      } catch {
        return "Fee voucher image is invalid - try uploading again";
      }
      try {
        new URL(form.resultCardUrl);
      } catch {
        return "Result card image is invalid - try uploading again";
      }
      if (form.incomeProofUrl.trim()) {
        try {
          new URL(form.incomeProofUrl);
        } catch {
          return "Income proof must be a valid URL";
        }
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
        ...(form.incomeProofUrl.trim()
          ? [
              {
                kind: "INCOME_PROOF",
                label: "Income proof",
                url: form.incomeProofUrl.trim(),
              },
            ]
          : []),
      ];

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
          classGrade: form.classGrade || place.grade,
          board: form.board,
          monthlyFee: Number(form.monthlyFee) || 0,
          outstandingFee: Number(form.outstandingFee) || 0,
          admissionFee: Number(form.admissionFee) || 0,
          examFee: Number(form.examFee) || 0,
          reason: form.reason,
          familyIncome: Number(form.familyIncome) || 0,
          schoolContact: form.schoolContact,
          principalContact: form.principalContact,
          locationNote: form.locationNote,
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
      window.setTimeout(() => {
        router.push("/assist/fee?submitted=1");
      }, 1200);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-moss/30 bg-moss/10 px-6 py-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-moss">
            Submitted
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">
            Request received
          </h1>
          <p className="mt-3 text-ink-muted">
            Your fee assistance request is under verification. We will review
            documents and publish it for donors if approved.
          </p>
          <Link href="/assist/fee" className="btn-primary mt-6 inline-flex">
            Back to fee campaigns
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/assist/fee" className="text-sm font-semibold text-wall">
        ← Fee campaigns
      </Link>
      <h1 className="mt-3 font-display text-3xl font-semibold text-ink">
        Education fee assistance
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        Verified support. Donations are paid directly to the school - never to
        the student.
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
            <Field
              label="Board"
              value={form.board}
              onChange={(v) => setField("board", v)}
              placeholder="BSEK / FBISE / …"
              required
            />
            <Field
              label="Class / grade"
              value={form.classGrade}
              onChange={(v) => setField("classGrade", v)}
              placeholder={place.grade || "e.g. Class 9"}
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
            <Field
              label="Monthly fee (PKR)"
              type="number"
              value={form.monthlyFee}
              onChange={(v) => setField("monthlyFee", v)}
            />
            <Field
              label="Outstanding fee (PKR)"
              type="number"
              value={form.outstandingFee}
              onChange={(v) => setField("outstandingFee", v)}
              required
            />
            <Field
              label="Admission fee (PKR)"
              type="number"
              value={form.admissionFee}
              onChange={(v) => setField("admissionFee", v)}
            />
            <Field
              label="Exam fee (PKR)"
              type="number"
              value={form.examFee}
              onChange={(v) => setField("examFee", v)}
            />
            <p className="rounded-lg border border-border bg-sand/70 px-3 py-2 text-sm">
              Request total: <strong>Rs {goal.toLocaleString()}</strong>
            </p>
            <Field
              label="Family monthly income (PKR)"
              type="number"
              value={form.familyIncome}
              onChange={(v) => setField("familyIncome", v)}
              required
            />
            <label className="flex flex-col gap-1 text-sm">
              <span className="label-text">Reason for assistance</span>
              <textarea
                className="input min-h-[120px]"
                value={form.reason}
                onChange={(e) => setField("reason", e.target.value)}
                required
              />
            </label>
            <ImageProofField
              label="Fee voucher image *"
              hint="Upload a clear photo of the fee voucher / challan"
              value={form.feeVoucherUrl}
              onChange={(v) => setField("feeVoucherUrl", v)}
            />
            <ImageProofField
              label="Result card image *"
              hint="Upload the latest result card / marksheet"
              value={form.resultCardUrl}
              onChange={(v) => setField("resultCardUrl", v)}
            />
            <ImageProofField
              label="Income proof (optional)"
              hint="Salary slip, or other income proof"
              value={form.incomeProofUrl}
              onChange={(v) => setField("incomeProofUrl", v)}
              optional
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
              <strong>{form.studentName}</strong> ·{" "}
              {form.classGrade || place.grade} ·{" "}
              {form.institutionName || "Selected school"}
            </p>
            <p>
              Request total: <strong>Rs {goal.toLocaleString()}</strong>
            </p>
            <p className="text-ink-muted">
              Guardian: {form.guardianName} · {form.guardianPhone}
            </p>
            <p className="rounded-lg border border-moss/25 bg-moss/10 px-3 py-2 text-moss">
              Funds go directly to the school. After fundraising, admin pays the
              school and uploads the receipt - then the request closes.
            </p>
            <ul className="list-inside list-disc text-ink-muted">
              <li>Fee voucher attached</li>
              <li>Result card attached</li>
              {form.incomeProofUrl ? <li>Income proof attached</li> : null}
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
                setStep((s) => Math.max(0, s - 1));
              }}
            >
              Back
            </button>
          ) : null}
          {step < STEPS.length - 1 ? (
            <button type="button" className="btn-primary" onClick={next}>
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
  optional,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
}) {
  const [fileError, setFileError] = useState("");
  const [fileName, setFileName] = useState("");

  async function onFile(file: File | null) {
    setFileError("");
    setFileName("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFileError("Please choose an image file");
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setFileError("Image must be under 2.5 MB");
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read file"));
      reader.readAsDataURL(file);
    });
    setFileName(file.name);
    onChange(dataUrl);
  }

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <span className="label-text">{label}</span>
      <p className="text-xs text-ink-soft">{hint}</p>
      <input
        type="file"
        accept="image/*"
        className="input file:mr-3 file:rounded-lg file:border-0 file:bg-sand-deep file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-ink"
        onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
      />
      {fileName ? (
        <p className="text-xs text-moss">Selected: {fileName}</p>
      ) : null}
      {value && value.startsWith("data:") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={value}
          alt=""
          className="mt-1 max-h-40 w-auto rounded-xl border border-border object-contain"
        />
      ) : null}
      <details className="mt-1">
        <summary className="cursor-pointer text-xs font-medium text-ink-muted">
          Or paste an image URL{optional ? " (optional)" : ""}
        </summary>
        <input
          className="input mt-2"
          type="url"
          value={value.startsWith("data:") ? "" : value}
          placeholder="https://…"
          onChange={(e) => {
            setFileName("");
            onChange(e.target.value);
          }}
        />
      </details>
      {fileError ? <span className="error-text">{fileError}</span> : null}
    </div>
  );
}
