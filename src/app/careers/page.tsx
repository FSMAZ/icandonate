"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteShell } from "@/components/SiteShell";
import { SuggestInput } from "@/components/SuggestInput";
import { MAIL_HR } from "@/lib/config";

const APPLY_PATH = "/careers?apply=1";
const LOGIN_HREF = `/login?next=${encodeURIComponent(APPLY_PATH)}`;
const SIGNUP_HREF = `/signup?next=${encodeURIComponent(APPLY_PATH)}`;

const schema = z.object({
  name: z.string().min(2, "Enter your name").max(80),
  email: z.string().email("Enter a valid email"),
  phone: z
    .string()
    .regex(/^3\d{9}$/, "Enter 10 digits starting with 3 (without 0)"),
  schoolName: z.string().min(2, "Enter your school name").max(160),
  schoolCity: z.string().min(2, "Enter the city").max(80),
  schoolDistrict: z.string().min(2, "Enter the district").max(80),
  schoolArea: z.string().min(2, "Enter the area").max(120),
  schoolAddress: z.string().min(4, "Enter the school address").max(200),
});

type FormData = z.infer<typeof schema>;

type SavedApplication = {
  name: string;
  email: string;
  phone: string;
  schoolName: string;
  schoolCity: string;
  schoolDistrict: string;
  schoolArea: string;
  schoolAddress: string;
  cvUrl: string;
  cvFileName: string;
};

type AreaOption = { label: string; district: string };

const duties = [
  "Research schools, educational institutions and community needs.",
  "Identify opportunities to support students through affordable books and education assistance.",
  "Collect and validate publicly available education-related information.",
  "Connect with schools and relevant stakeholders.",
  "Prepare short research reports and maintain accurate records.",
];

const requirements = [
  "Currently working as a teacher (preferred).",
  "Good research, communication and documentation skills.",
  "Familiarity with schools and the local education system.",
  "Responsible, detail-oriented and comfortable working independently.",
];

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  schoolName: "",
  schoolCity: "Karachi",
  schoolDistrict: "",
  schoolArea: "",
  schoolAddress: "",
};

function CareersPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const wantsApply = searchParams.get("apply") === "1";
  const [showForm, setShowForm] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");
  const [saved, setSaved] = useState<SavedApplication | null>(null);
  const [districts, setDistricts] = useState<string[]>([]);
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const [cvUrl, setCvUrl] = useState("");
  const [cvFileName, setCvFileName] = useState("");
  const [cvBusy, setCvBusy] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: emptyForm,
  });

  const district = useWatch({ control, name: "schoolDistrict" });
  const areaOptions = useMemo(() => {
    const wanted = (district || "").trim().toLowerCase();
    const inDistrict = areas.filter(
      (item) => item.district.toLowerCase() === wanted,
    );
    // An unknown or empty district still offers every area.
    const source = inDistrict.length > 0 ? inDistrict : areas;
    return Array.from(new Set(source.map((item) => item.label))).sort((a, b) =>
      a.localeCompare(b),
    );
  }, [areas, district]);

  useEffect(() => {
    let cancelled = false;
    async function loadPlaces() {
      try {
        const res = await fetch("/api/areas", { cache: "no-store" });
        const json = await res.json();
        if (cancelled || !res.ok) return;
        setDistricts(Array.isArray(json.districts) ? json.districts : []);
        const rows: { name?: string; town?: string; district?: string }[] =
          Array.isArray(json.areas) ? json.areas : [];
        setAreas(
          rows
            .map((item) => ({
              label: item.town || item.name || "",
              district: item.district || "",
            }))
            .filter((item) => item.label),
        );
      } catch {
        // Free-text district and area still work if the list fails.
      }
    }
    void loadPlaces();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    async function loadProfile() {
      try {
        const res = await fetch("/api/careers", { cache: "no-store" });
        const json = await res.json();
        if (cancelled || !res.ok) return;
        if (json.application) {
          const nextSaved = {
            name: json.application.name || "",
            email: json.application.email || "",
            phone: json.application.phone || "",
            schoolName: json.application.schoolName || "",
            schoolCity: json.application.schoolCity || "Karachi",
            schoolDistrict: json.application.schoolDistrict || "",
            schoolArea: json.application.schoolArea || "",
            schoolAddress:
              json.application.schoolAddress ||
              json.application.schoolLocation ||
              "",
            cvUrl: json.application.cvUrl || "",
            cvFileName: json.application.cvFileName || "",
          };
          setSaved(nextSaved);
          setCvUrl(nextSaved.cvUrl);
          setCvFileName(nextSaved.cvFileName);
          reset({
            ...emptyForm,
            ...nextSaved,
          });
        } else if (json.profile) {
          reset({
            ...emptyForm,
            name: json.profile.name || "",
            email: json.profile.email || "",
            phone: json.profile.phone || "",
          });
        }
      } catch {
        // Keep the empty form if profile load fails.
      }
    }

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [status, reset]);

  useEffect(() => {
    if (!wantsApply) return;
    if (status === "unauthenticated") {
      router.replace(LOGIN_HREF);
      return;
    }
    if (status === "authenticated") {
      setShowForm(true);
    }
  }, [wantsApply, status, router]);

  function onApply() {
    setServerError("");
    if (status === "loading") return;
    if (status !== "authenticated") {
      router.push(LOGIN_HREF);
      return;
    }
    setShowForm(true);
    setDone(false);
  }

  async function onCvChange(file: File | undefined) {
    if (!file) return;
    setServerError("");
    setCvBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/careers/cv", {
        method: "POST",
        body,
      });
      const json = await res.json();
      if (res.status === 401) {
        router.push(LOGIN_HREF);
        return;
      }
      if (!res.ok) {
        setServerError(json.error ?? "Could not upload your CV");
        return;
      }
      setCvUrl(json.url || "");
      setCvFileName(json.fileName || file.name);
    } catch {
      setServerError("Could not upload your CV");
    } finally {
      setCvBusy(false);
    }
  }

  async function onSubmit(data: FormData) {
    setServerError("");
    if (!cvUrl) {
      setServerError("Upload your CV");
      return;
    }
    try {
      const res = await fetch("/api/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, cvUrl, cvFileName }),
      });
      const json = await res.json();
      if (res.status === 401) {
        router.push(LOGIN_HREF);
        return;
      }
      if (!res.ok) {
        setServerError(json.error ?? "Could not send your application");
        return;
      }
      setSaved({
        ...data,
        cvUrl,
        cvFileName,
      });
      setDone(true);
    } catch {
      setServerError("Could not send your application");
    }
  }

  return (
    <SiteShell narrow>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
        Careers
      </p>
      <h1 className="mt-3 font-display text-display-lg font-semibold text-wall">
        We are hiring a teacher researcher
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink-muted">
        We are looking for passionate researchers who are currently working as
        teachers and understand the education system, school structures and the
        challenges faced by students and families.
      </p>

      <div className="mt-6 rounded-2xl border border-border bg-surface px-5 py-4">
        <h2 className="font-display text-lg font-semibold text-ink">
          Teacher Researcher
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Part-time · Remote · 10 days contract · Flexible
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          This is a 10 days contract. To apply, log in or create an account,
          then send a short form with your school details and CV.
        </p>

        <h3 className="mt-5 text-sm font-semibold text-ink">Key responsibilities</h3>
        <ul className="mt-2 space-y-2 text-sm text-ink-muted">
          {duties.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <h3 className="mt-5 text-sm font-semibold text-ink">
          Requirements
        </h3>
        <ul className="mt-2 space-y-2 text-sm text-ink-muted">
          {requirements.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <h3 className="mt-5 text-sm font-semibold text-ink">Why join us?</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Be part of a social-impact initiative working to make education more
          accessible through community support and verified assistance.
        </p>

        {!showForm && !done && (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button type="button" className="btn-primary" onClick={onApply}>
              Apply for this role
            </button>
            {status !== "authenticated" && (
              <Link href={SIGNUP_HREF} className="btn-secondary">
                Create account
              </Link>
            )}
          </div>
        )}
      </div>

      {done ? (
        <div className="panel mt-8">
          <h2 className="font-display text-xl font-semibold text-wall">
            Application sent
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            We have your details. If there is a fit, we will contact you from{" "}
            {MAIL_HR} on the email or number you shared.
          </p>
          {saved && (
            <p className="mt-3 text-sm text-ink">
              {saved.schoolName} · {saved.schoolArea}, {saved.schoolDistrict}
            </p>
          )}
          <button
            type="button"
            className="btn-secondary mt-5"
            onClick={() => {
              setDone(false);
              setShowForm(true);
            }}
          >
            Update application
          </button>
        </div>
      ) : showForm && status === "authenticated" ? (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="panel mt-8 flex flex-col gap-4"
        >
          <h2 className="font-display text-xl font-semibold text-wall">
            {saved ? "Update your application" : "Apply for this role"}
          </h2>
          <p className="text-sm text-ink-muted">
            Fill in your name, contact, school details, and upload your CV.
          </p>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Full name</span>
            <input
              {...register("name")}
              className="input"
              placeholder="Your name"
              autoComplete="name"
            />
            {errors.name && (
              <span className="error-text">{errors.name.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Email</span>
            <input
              {...register("email")}
              type="email"
              className="input"
              placeholder="you@email.com"
              autoComplete="email"
            />
            {errors.email && (
              <span className="error-text">{errors.email.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Phone</span>
            <div className="flex gap-2">
              <div
                className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-border bg-sand-deep px-3 text-sm font-semibold text-ink"
                aria-hidden
              >
                <span>+92</span>
              </div>
              <input
                {...register("phone")}
                type="tel"
                className="input"
                placeholder="3XXXXXXXXX"
                inputMode="numeric"
                autoComplete="tel-national"
              />
            </div>
            {errors.phone && (
              <span className="error-text">{errors.phone.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">School name</span>
            <input
              {...register("schoolName")}
              className="input"
              placeholder="Full school name"
            />
            {errors.schoolName && (
              <span className="error-text">{errors.schoolName.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">City</span>
            <input
              {...register("schoolCity")}
              className="input"
              placeholder="Karachi"
              autoComplete="address-level2"
            />
            {errors.schoolCity && (
              <span className="error-text">{errors.schoolCity.message}</span>
            )}
          </label>

          <div className="flex flex-col gap-1.5 text-sm">
            <label htmlFor="career-district" className="label-text">
              District
            </label>
            <Controller
              control={control}
              name="schoolDistrict"
              render={({ field }) => (
                <SuggestInput
                  id="career-district"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  options={districts}
                  placeholder="School district"
                  invalid={Boolean(errors.schoolDistrict)}
                />
              )}
            />
            {errors.schoolDistrict && (
              <span className="error-text">{errors.schoolDistrict.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5 text-sm">
            <label htmlFor="career-area" className="label-text">
              Area
            </label>
            <Controller
              control={control}
              name="schoolArea"
              render={({ field }) => (
                <SuggestInput
                  id="career-area"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  options={areaOptions}
                  placeholder="Area or town"
                  invalid={Boolean(errors.schoolArea)}
                />
              )}
            />
            {errors.schoolArea && (
              <span className="error-text">{errors.schoolArea.message}</span>
            )}
          </div>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">School address</span>
            <input
              {...register("schoolAddress")}
              className="input"
              placeholder="Street, block, or plot"
            />
            {errors.schoolAddress && (
              <span className="error-text">{errors.schoolAddress.message}</span>
            )}
          </label>

          <label className="relative flex cursor-pointer flex-col gap-1.5 text-sm">
            <span className="label-text">CV</span>
            <span className="input flex items-center gap-3 !py-2 focus-within:!border-wall">
              <span className="shrink-0 rounded-lg bg-wall px-3 py-1.5 text-sm font-semibold text-sand">
                {cvFileName ? "Change file" : "Choose file"}
              </span>
              <span
                className={`min-w-0 truncate ${cvFileName ? "text-ink" : "text-ink-soft"}`}
              >
                {cvBusy ? "Uploading…" : cvFileName || "No file chosen"}
              </span>
            </span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              disabled={cvBusy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                void onCvChange(file);
              }}
            />
            <span className="text-xs text-ink-soft">
              PDF or Word, under 5 MB
            </span>
          </label>

          {serverError && (
            <p className="error-text" role="alert">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || cvBusy}
            className="btn-primary"
          >
            {isSubmitting ? "Sending…" : "Submit application"}
          </button>
        </form>
      ) : wantsApply && status === "loading" ? (
        <p className="mt-8 muted">Checking your account…</p>
      ) : null}

      <Link href="/" className="link-quiet mt-8 inline-flex">
        ← Back home
      </Link>
    </SiteShell>
  );
}

export default function CareersPage() {
  return (
    <Suspense
      fallback={
        <SiteShell narrow>
          <p className="muted">Loading careers…</p>
        </SiteShell>
      }
    >
      <CareersPageInner />
    </Suspense>
  );
}
