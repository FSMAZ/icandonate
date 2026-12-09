"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteShell } from "@/components/SiteShell";
import {
  LISTING_CITY,
  TEACHER_EXPERIENCE,
  TEACHER_GRADES,
  TEACHER_MODES,
  TEACHER_SUBJECTS,
} from "@/lib/config";

const experienceValues = TEACHER_EXPERIENCE.map((item) => item.value) as [
  (typeof TEACHER_EXPERIENCE)[number]["value"],
  ...(typeof TEACHER_EXPERIENCE)[number]["value"][],
];

const modeValues = TEACHER_MODES.map((item) => item.value) as [
  (typeof TEACHER_MODES)[number]["value"],
  ...(typeof TEACHER_MODES)[number]["value"][],
];

const schema = z.object({
  name: z.string().min(2, "Enter your name").max(80),
  email: z.string().email("Enter a valid email"),
  phone: z
    .string()
    .regex(/^3\d{9}$/, "Enter 10 digits starting with 3 (without 0)"),
  city: z.string().min(2, "Enter your city").max(80),
  subjects: z
    .array(z.enum(TEACHER_SUBJECTS))
    .min(1, "Select at least one subject"),
  grades: z
    .array(z.enum(TEACHER_GRADES))
    .min(1, "Select at least one class band"),
  qualification: z
    .string()
    .min(2, "Enter your qualification")
    .max(160),
  experience: z.enum(experienceValues, { message: "Select your experience" }),
  mode: z.enum(modeValues, { message: "Select how you can teach" }),
  about: z
    .string()
    .min(20, "Write a short note about your teaching")
    .max(2000),
});

type FormData = z.infer<typeof schema>;

const duties = [
  "Teach one or more school subjects to students in Karachi.",
  "Help students work through their school syllabus and textbooks.",
  "Keep sessions clear, patient, and focused on the class they are in.",
  "Stay in touch about class times and what the student should revise next.",
];

const lookingFor = [
  "You can teach at least one subject listed on this page.",
  "You explain in Urdu, English, or both, in a way students follow.",
  "You are reliable with time and student follow-up.",
  "You are in Karachi, or you can teach students here online.",
];

export default function CareersPage() {
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");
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
      city: LISTING_CITY,
      subjects: [],
      grades: [],
      qualification: "",
      about: "",
    },
  });

  async function onSubmit(data: FormData) {
    setServerError("");
    try {
      const res = await fetch("/api/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? "Could not send your application");
        return;
      }
      setDone(true);
      reset({
        name: "",
        email: "",
        phone: "",
        city: LISTING_CITY,
        subjects: [],
        grades: [],
        qualification: "",
        about: "",
      });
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
        icandonate is looking for a teacher in Karachi who can support school
        students with their subjects. If that is you, read the role and send
        your details below.
      </p>

      <div className="mt-6 rounded-2xl border border-border bg-surface px-5 py-4">
        <h2 className="font-display text-lg font-semibold text-ink">
          Teacher
        </h2>
        <p className="mt-1 text-sm text-ink-muted">Karachi · School subjects</p>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Students here use donated books and school material to keep up with
          class. We need a teacher who can sit with that work and make the next
          chapter easier to understand.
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

        <h3 className="mt-5 text-sm font-semibold text-ink">Classes</h3>
        <p className="mt-2 text-sm text-ink-muted">
          {TEACHER_GRADES.join(" · ")}
        </p>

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
          <button
            type="button"
            className="btn-secondary mt-5"
            onClick={() => setDone(false)}
          >
            Submit another
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="panel mt-8 flex flex-col gap-4"
        >
          <h2 className="font-display text-xl font-semibold text-wall">
            Apply for this role
          </h2>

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
            <span className="label-text">City</span>
            <input
              {...register("city")}
              className="input"
              placeholder="Karachi"
              autoComplete="address-level2"
            />
            {errors.city && (
              <span className="error-text">{errors.city.message}</span>
            )}
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="label-text text-sm">
              Subjects you can teach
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

          <fieldset className="flex flex-col gap-2">
            <legend className="label-text text-sm">Classes you can teach</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {TEACHER_GRADES.map((grade) => (
                <label key={grade} className="choice !min-h-0 py-2.5">
                  <input type="checkbox" value={grade} {...register("grades")} />
                  <span className="text-sm">{grade}</span>
                </label>
              ))}
            </div>
            {errors.grades && (
              <span className="error-text">{errors.grades.message}</span>
            )}
          </fieldset>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Qualification</span>
            <input
              {...register("qualification")}
              className="input"
              placeholder="B.Ed, BS, MSc, or the degree you hold"
            />
            {errors.qualification && (
              <span className="error-text">{errors.qualification.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Teaching experience</span>
            <select {...register("experience")} className="input" defaultValue="">
              <option value="" disabled>
                Select experience
              </option>
              {TEACHER_EXPERIENCE.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            {errors.experience && (
              <span className="error-text">{errors.experience.message}</span>
            )}
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="label-text text-sm">How can you teach?</legend>
            {TEACHER_MODES.map((item) => (
              <label key={item.value} className="choice !min-h-0 py-2.5">
                <input type="radio" value={item.value} {...register("mode")} />
                <span className="text-sm">{item.label}</span>
              </label>
            ))}
            {errors.mode && (
              <span className="error-text">{errors.mode.message}</span>
            )}
          </fieldset>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">About your teaching</span>
            <textarea
              {...register("about")}
              rows={4}
              className="input min-h-[120px] resize-y"
              placeholder="Which classes you have taught, and how you like to teach"
            />
            {errors.about && (
              <span className="error-text">{errors.about.message}</span>
            )}
          </label>

          {serverError && (
            <p className="error-text" role="alert">
              {serverError}
            </p>
          )}

          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? "Sending…" : "Submit application"}
          </button>
        </form>
      )}

      <Link href="/" className="link-quiet mt-8 inline-flex">
        ← Back home
      </Link>
    </SiteShell>
  );
}
