"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const STEPS = [
  "Patient",
  "Condition",
  "Documents",
  "Payee",
  "Review",
] as const;

type DocRow = { kind: string; label: string; url: string };

const REQUIRED_DOCS: DocRow[] = [
  { kind: "PRESCRIPTION", label: "Prescription", url: "" },
  { kind: "MEDICAL_REPORT", label: "Medical reports", url: "" },
  { kind: "HOSPITAL_LETTER", label: "Hospital letter", url: "" },
  { kind: "CNIC", label: "CNIC", url: "" },
  { kind: "INCOME_PROOF", label: "Income proof", url: "" },
];

const OPTIONAL_DOCS: DocRow[] = [
  { kind: "LAB_REPORT", label: "Lab reports", url: "" },
  { kind: "MEDICAL_IMAGE", label: "Medical images", url: "" },
];

export default function NewMedicalAssistancePage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    patientName: "",
    guardianName: "",
    guardianPhone: "",
    age: "",
    gender: "male",
    disease: "",
    hospitalName: "",
    doctorName: "",
    estimatedCost: "",
    requiredAmount: "",
    treatmentPlan: "",
    patientStory: "",
    patientCnic: "",
    payeePreference: "HOSPITAL" as "HOSPITAL" | "PHARMACY",
    zakatEligible: true,
  });
  const [docs, setDocs] = useState<DocRow[]>([
    ...REQUIRED_DOCS,
    ...OPTIONAL_DOCS,
  ]);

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
      if (!form.patientName.trim()) return "Patient name is required";
      if (!form.guardianName.trim()) return "Guardian is required";
      if (!form.age || Number(form.age) < 0) return "Age is required";
      if (!form.patientCnic.trim()) return "CNIC is required";
      if (!form.guardianPhone.trim()) return "Guardian phone is required";
    }
    if (step === 1) {
      if (!form.disease.trim()) return "Disease / condition is required";
      if (!form.hospitalName.trim()) return "Hospital is required";
      if (!form.doctorName.trim()) return "Doctor is required";
      if (Number(form.estimatedCost) < 500) return "Estimated cost min Rs 500";
      if (Number(form.requiredAmount) < 500) return "Required amount min Rs 500";
      if (form.patientStory.trim().length < 20) {
        return "Patient story must be at least 20 characters";
      }
      if (form.treatmentPlan.trim().length < 20) {
        return "Treatment plan must be at least 20 characters";
      }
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
          type: "MEDICAL",
          patientName: form.patientName,
          guardianName: form.guardianName,
          guardianPhone: form.guardianPhone,
          age: Number(form.age),
          gender: form.gender,
          disease: form.disease,
          hospitalName: form.hospitalName,
          doctorName: form.doctorName,
          estimatedCost: Number(form.estimatedCost),
          requiredAmount: Number(form.requiredAmount),
          treatmentPlan: form.treatmentPlan,
          patientStory: form.patientStory,
          patientCnic: form.patientCnic,
          payeePreference: form.payeePreference,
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
      router.push("/assist/medical?submitted=1");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/assist/medical" className="text-sm font-semibold text-wall">
        ← Medical campaigns
      </Link>
      <h1 className="mt-3 font-display text-3xl font-semibold text-ink">
        Medical assistance request
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        Verified treatment support. Donations go to the hospital or pharmacy —
        never to the patient.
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
              label="Patient name"
              value={form.patientName}
              onChange={(v) => setField("patientName", v)}
              required
            />
            <Field
              label="Guardian"
              value={form.guardianName}
              onChange={(v) => setField("guardianName", v)}
              required
            />
            <Field
              label="Age"
              type="number"
              value={form.age}
              onChange={(v) => setField("age", v)}
              required
            />
            <label className="flex flex-col gap-1 text-sm">
              <span className="label-text">Gender *</span>
              <select
                className="input"
                value={form.gender}
                onChange={(e) => setField("gender", e.target.value)}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </label>
            <Field
              label="Patient / guardian CNIC"
              value={form.patientCnic}
              onChange={(v) => setField("patientCnic", v)}
              placeholder="12345-1234567-1"
              required
            />
            <Field
              label="Guardian phone"
              value={form.guardianPhone}
              onChange={(v) => setField("guardianPhone", v)}
              required
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Field
              label="Disease / condition"
              value={form.disease}
              onChange={(v) => setField("disease", v)}
              required
            />
            <Field
              label="Hospital"
              value={form.hospitalName}
              onChange={(v) => setField("hospitalName", v)}
              required
            />
            <Field
              label="Doctor"
              value={form.doctorName}
              onChange={(v) => setField("doctorName", v)}
              required
            />
            <Field
              label="Estimated cost (PKR)"
              type="number"
              value={form.estimatedCost}
              onChange={(v) => setField("estimatedCost", v)}
              required
            />
            <Field
              label="Required amount (PKR)"
              type="number"
              value={form.requiredAmount}
              onChange={(v) => setField("requiredAmount", v)}
              required
            />
            <label className="flex flex-col gap-1 text-sm">
              <span className="label-text">Patient story *</span>
              <textarea
                className="input min-h-[100px]"
                value={form.patientStory}
                onChange={(e) => setField("patientStory", e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="label-text">Treatment plan *</span>
              <textarea
                className="input min-h-[100px]"
                value={form.treatmentPlan}
                onChange={(e) => setField("treatmentPlan", e.target.value)}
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
              Paste secure document links. Required documents are checked during
              medical verification.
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
            <p className="text-sm text-ink-muted">
              Funds are paid directly to the hospital or pharmacy — never to the
              patient.
            </p>
            <label className="flex flex-col gap-1 text-sm">
              <span className="label-text">Preferred payee</span>
              <select
                className="input"
                value={form.payeePreference}
                onChange={(e) =>
                  setField(
                    "payeePreference",
                    e.target.value as "HOSPITAL" | "PHARMACY",
                  )
                }
              >
                <option value="HOSPITAL">Hospital</option>
                <option value="PHARMACY">Pharmacy</option>
              </select>
            </label>
          </>
        ) : null}

        {step === 4 ? (
          <div className="space-y-3 text-sm">
            <p>
              <strong>{form.patientName}</strong> · age {form.age} ·{" "}
              {form.disease}
            </p>
            <p>
              {form.hospitalName} · Dr. {form.doctorName}
            </p>
            <p>
              Required:{" "}
              <strong>
                Rs {Number(form.requiredAmount || 0).toLocaleString()}
              </strong>{" "}
              → {form.payeePreference.toLowerCase()}
            </p>
            <p className="rounded-lg bg-moss/10 px-3 py-2 text-moss">
              After fundraising, admin pays the hospital/pharmacy and uploads
              invoices, bills, and treatment report — then the campaign closes
              automatically.
            </p>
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
              {submitting ? "Submitting…" : "Submit for medical verification"}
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
        {required ? "" : ""}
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
