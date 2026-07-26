"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  InstitutionCascade,
  type InstitutionFilterValue,
} from "@/components/InstitutionCascade";

const STEPS = [
  "Student",
  "Fees",
  "Documents",
  "Contacts",
  "Review",
] as const;

type DocRow = { kind: string; label: string; url: string };

const REQUIRED_DOCS: DocRow[] = [
  { kind: "GUARDIAN_CNIC", label: "Guardian CNIC", url: "" },
  { kind: "STUDENT_B_FORM", label: "Student B-Form", url: "" },
  { kind: "FEE_VOUCHER", label: "Fee voucher", url: "" },
  { kind: "INCOME_PROOF", label: "Income proof", url: "" },
];

const OPTIONAL_DOCS: DocRow[] = [
  { kind: "UTILITY_BILL", label: "Utility bills", url: "" },
  { kind: "SUPPORTING", label: "Supporting documents", url: "" },
];

export default function NewFeeAssistancePage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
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
    studentBForm: "",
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
  });
  const [docs, setDocs] = useState<DocRow[]>([
    ...REQUIRED_DOCS,
    ...OPTIONAL_DOCS,
  ]);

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

  function setDocUrl(kind: string, url: string) {
    setDocs((rows) =>
      rows.map((r) => (r.kind === kind ? { ...r, url } : r)),
    );
  }

  function validateStep(): string | null {
    if (step === 0) {
      if (!form.studentName.trim()) return "Student name is required";
      if (!form.fatherName.trim()) return "Father name is required";
      if (!form.guardianName.trim()) return "Guardian name is required";
      if (!form.guardianCnic.trim()) return "Guardian CNIC is required";
      if (!form.studentBForm.trim()) return "Student B-Form is required";
      if (!form.classGrade.trim() && !place.grade) return "Class / grade is required";
      if (!form.board.trim()) return "Board is required";
      if (!form.institutionName.trim() && !place.schoolId) {
        return "Select an institution or enter its name";
      }
    }
    if (step === 1) {
      if (goal < 500) return "Total request must be at least Rs 500";
      if (!form.reason.trim() || form.reason.trim().length < 20) {
        return "Please explain the reason (at least 20 characters)";
      }
      if (form.familyIncome === "") return "Family income is required";
    }
    if (step === 2) {
      for (const d of REQUIRED_DOCS) {
        const row = docs.find((x) => x.kind === d.kind);
        if (!row?.url?.trim()) return `Upload URL for ${d.label}`;
        try {
          new URL(row.url);
        } catch {
          return `${d.label} must be a valid URL`;
        }
      }
    }
    if (step === 3) {
      if (!form.schoolContact.trim()) return "School contact is required";
      if (!form.guardianPhone.trim()) return "Guardian phone is required";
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
      const documents = docs
        .filter((d) => d.url.trim())
        .map((d) => ({
          kind: d.kind,
          label: d.label,
          url: d.url.trim(),
        }));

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
          studentBForm: form.studentBForm,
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
      if (!res.ok) throw new Error(json.error || "Failed to create");

      const submitRes = await fetch(
        `/api/assist/cases/${json.campaign.id}/submit`,
        { method: "POST" },
      );
      const submitJson = await submitRes.json();
      if (!submitRes.ok) {
        throw new Error(submitJson.error || "Created but submit failed");
      }
      router.push("/assist/fee?submitted=1");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSubmitting(false);
    }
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
        Zadqa-style verified support. Donations are paid directly to the school
        — never to the student.
      </p>

      <ol className="mt-6 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              i === step
                ? "bg-wall text-sand"
                : i < step
                  ? "bg-moss/20 text-moss"
                  : "bg-sand text-ink-muted"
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
              label="Student B-Form"
              value={form.studentBForm}
              onChange={(v) => setField("studentBForm", v)}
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
            <p className="rounded-lg bg-sand/70 px-3 py-2 text-sm">
              Campaign goal: <strong>Rs {goal.toLocaleString()}</strong>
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
          <>
            <p className="text-sm text-ink-muted">
              Paste secure document links (Drive / Dropbox / image URL). Required
              documents must be uploaded before verification.
            </p>
            {docs.map((d) => (
              <Field
                key={d.kind}
                label={
                  REQUIRED_DOCS.some((r) => r.kind === d.kind)
                    ? `${d.label} *`
                    : `${d.label} (optional)`
                }
                type="url"
                value={d.url}
                onChange={(v) => setDocUrl(d.kind, v)}
                placeholder="https://…"
              />
            ))}
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Field
              label="Guardian phone"
              value={form.guardianPhone}
              onChange={(v) => setField("guardianPhone", v)}
              required
            />
            <Field
              label="School contact"
              value={form.schoolContact}
              onChange={(v) => setField("schoolContact", v)}
              required
            />
            <Field
              label="Principal contact"
              value={form.principalContact}
              onChange={(v) => setField("principalContact", v)}
            />
            <Field
              label="Location / area note"
              value={form.locationNote}
              onChange={(v) => setField("locationNote", v)}
              placeholder="Town / landmark"
            />
          </>
        ) : null}

        {step === 4 ? (
          <div className="space-y-3 text-sm">
            <p>
              <strong>{form.studentName}</strong> · {form.classGrade || place.grade}{" "}
              · {form.institutionName || "Selected school"}
            </p>
            <p>
              Goal: <strong>Rs {goal.toLocaleString()}</strong> (outstanding +
              admission + exam)
            </p>
            <p className="rounded-lg bg-moss/10 px-3 py-2 text-moss">
              Funds go directly to the school. After fundraising, admin pays the
              school and uploads the receipt — then the campaign closes
              automatically.
            </p>
            <ul className="list-inside list-disc text-ink-muted">
              {docs
                .filter((d) => d.url)
                .map((d) => (
                  <li key={d.kind}>{d.label}</li>
                ))}
            </ul>
          </div>
        ) : null}

        {error ? <p className="error-text">{error}</p> : null}

        <div className="flex flex-wrap gap-2 pt-2">
          {step > 0 ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setStep((s) => s - 1)}
              disabled={submitting}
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
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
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
