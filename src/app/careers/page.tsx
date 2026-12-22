"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteShell } from "@/components/SiteShell";
import { TEACHER_SUBJECTS } from "@/lib/config";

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
  schoolLocation: z.string().min(2, "Enter the school location").max(160),
  subjects: z
    .array(z.enum(TEACHER_SUBJECTS))
    .min(1, "Select at least one subject"),
});

type FormData = z.infer<typeof schema>;

type SavedApplication = {
  name: string;
  email: string;
  phone: string;
  schoolName: string;
  schoolLocation: string;
  subjects: string[];
};

const duties = [
  "Work remotely with students for 15 days.",
  "Help with the school subjects you already teach.",
  "Keep each session clear, patient, and on time.",
  "Share what the student should revise next.",
];

const lookingFor = [
  "Male and female teachers can apply.",
  "You can work remotely for 15 days.",
  "You teach at least one subject listed on this page.",
  "You can share your school name and school location.",
];

function CareersPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const wantsApply = searchParams.get("apply") === "1";
  const [showForm, setShowForm] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");
  const [saved, setSaved] = useState<SavedApplication | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      schoolName: "",
      schoolLocation: "",
      subjects: [],
    },
  });

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    async function loadProfile() {
      try {
        const res = await fetch("/api/careers", { cache: "no-store" });
        const json = await res.json();
        if (cancelled || !res.ok) return;
        if (json.application) {
          setSaved(json.application);
          reset({
            name: json.application.name || "",
            email: json.application.email || "",
            phone: json.application.phone || "",
            schoolName: json.application.schoolName || "",
            schoolLocation: json.application.schoolLocation || "",
            subjects: json.application.subjects || [],
          });
        } else if (json.profile) {
          reset({
            name: json.profile.name || "",
            email: json.profile.email || "",
            phone: json.profile.phone || "",
            schoolName: "",
            schoolLocation: "",
            subjects: [],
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

  async function onSubmit(data: FormData) {
    setServerError("");
    try {
      const res = await fetch("/api/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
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
        name: data.name,
        email: data.email,
        phone: data.phone,
        schoolName: data.schoolName,
        schoolLocation: data.schoolLocation,
        subjects: data.subjects,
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
        We are hiring a teacher
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink-muted">
        icandonate is looking for a teacher who can work remotely for 15 days.
        Male and female teachers can apply. Read the role first, then apply.
      </p>

      <div className="mt-6 rounded-2xl border border-border bg-surface px-5 py-4">
        <h2 className="font-display text-lg font-semibold text-ink">Teacher</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Remote · 15 days · Male and female
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          This is a short remote role. After you apply, you will log in or
          create an account, then send a short form with your school details.
        </p>

        <h3 className="mt-5 text-sm font-semibold text-ink">What you will do</h3>
        <ul className="mt-2 space-y-2 text-sm text-ink-muted">
          {duties.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <h3 className="mt-5 text-sm font-semibold text-ink">Subjects</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {TEACHER_SUBJECTS.map((subject) => (
            <li
              key={subject}
              className="rounded-full border border-border bg-sand px-3 py-1 text-xs font-medium text-ink"
            >
              {subject}
            </li>
          ))}
        </ul>

        <h3 className="mt-5 text-sm font-semibold text-ink">
          What we are looking for
        </h3>
        <ul className="mt-2 space-y-2 text-sm text-ink-muted">
          {lookingFor.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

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
            We have your details. If there is a fit, we will contact you on the
            email or number you shared.
          </p>
          {saved && (
            <p className="mt-3 text-sm text-ink">
              {saved.schoolName} · {saved.schoolLocation}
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
            Fill in your name, contact, school, and the subjects you know well.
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
              placeholder="The school you teach at"
            />
            {errors.schoolName && (
              <span className="error-text">{errors.schoolName.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">School location</span>
            <input
              {...register("schoolLocation")}
              className="input"
              placeholder="Area, city"
            />
            {errors.schoolLocation && (
              <span className="error-text">{errors.schoolLocation.message}</span>
            )}
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="label-text text-sm">
              Subjects you are expert in
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {TEACHER_SUBJECTS.map((subject) => (
                <label key={subject} className="choice !min-h-0 py-2.5">
                  <input
                    type="checkbox"
                    value={subject}
                    {...register("subjects")}
                  />
                  <span className="text-sm">{subject}</span>
                </label>
              ))}
            </div>
            {errors.subjects && (
              <span className="error-text">{errors.subjects.message}</span>
            )}
          </fieldset>

          {serverError && (
            <p className="error-text" role="alert">
              {serverError}
            </p>
          )}

          <button type="submit" disabled={isSubmitting} className="btn-primary">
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
