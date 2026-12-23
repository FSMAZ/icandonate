"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteShell } from "@/components/SiteShell";
import {
  RESEARCH_APPLICANT_ROLES,
  RESEARCH_SCHOOL_GENDERS,
  RESEARCH_SCHOOL_LEVELS,
  RESEARCH_SCHOOL_SHIFTS,
  RESEARCH_SCHOOL_TYPES,
  SCHOOL_BOARDS,
} from "@/lib/config";

const APPLY_PATH = "/careers?apply=1";
const LOGIN_HREF = `/login?next=${encodeURIComponent(APPLY_PATH)}`;
const SIGNUP_HREF = `/signup?next=${encodeURIComponent(APPLY_PATH)}`;

const schema = z.object({
  name: z.string().min(2, "Enter your name").max(80),
  email: z.string().email("Enter a valid email"),
  phone: z
    .string()
    .regex(/^3\d{9}$/, "Enter 10 digits starting with 3 (without 0)"),
  applicantRole: z.enum(RESEARCH_APPLICANT_ROLES, {
    message: "Select your role at the school",
  }),
  schoolName: z.string().min(2, "Enter your school name").max(160),
  schoolCampus: z.string().max(120).optional(),
  schoolType: z.enum(RESEARCH_SCHOOL_TYPES, { message: "Select the school type" }),
  schoolBoard: z.enum(SCHOOL_BOARDS, { message: "Select the school board" }),
  schoolLevel: z.enum(RESEARCH_SCHOOL_LEVELS, {
    message: "Select the school level",
  }),
  schoolGender: z.enum(RESEARCH_SCHOOL_GENDERS, {
    message: "Select boys, girls, or co-educational",
  }),
  schoolShift: z.enum(RESEARCH_SCHOOL_SHIFTS, {
    message: "Select the school shift",
  }),
  schoolCity: z.string().min(2, "Enter the city").max(80),
  schoolDistrict: z.string().min(2, "Enter the district").max(80),
  schoolArea: z.string().min(2, "Enter the area").max(120),
  schoolAddress: z.string().min(4, "Enter the school address").max(200),
  schoolLandmark: z.string().min(2, "Enter a nearby landmark").max(160),
  schoolPhone: z.string().max(20).optional(),
});

type FormData = z.infer<typeof schema>;

type SavedApplication = {
  name: string;
  email: string;
  phone: string;
  applicantRole: string;
  schoolName: string;
  schoolCampus: string;
  schoolCity: string;
  schoolDistrict: string;
  schoolArea: string;
  schoolAddress: string;
  schoolLandmark: string;
  schoolPhone: string;
  schoolType: string;
  schoolBoard: string;
  schoolLevel: string;
  schoolGender: string;
  schoolShift: string;
};

const duties = [
  "Work as a teacher researcher for 10 days.",
  "Work up to 9 hours a day.",
  "Collect clear details about schools, including district and area.",
  "Keep notes accurate and share them on time.",
];

const lookingFor = [
  "Male and female applicants can apply.",
  "You can work for 10 days, up to 9 hours a day.",
  "You are a teacher, or you work with a school.",
  "You can share the school name, campus, district, area, address, and other school details.",
];

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  schoolName: "",
  schoolCampus: "",
  schoolCity: "",
  schoolDistrict: "",
  schoolArea: "",
  schoolAddress: "",
  schoolLandmark: "",
  schoolPhone: "",
};

function pickOption<T extends string>(
  value: string,
  options: readonly T[],
): T | undefined {
  return options.includes(value as T) ? (value as T) : undefined;
}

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
  const [areas, setAreas] = useState<string[]>([]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: emptyForm,
  });

  useEffect(() => {
    let cancelled = false;
    async function loadPlaces() {
      try {
        const res = await fetch("/api/areas", { cache: "no-store" });
        const json = await res.json();
        if (cancelled || !res.ok) return;
        setDistricts(Array.isArray(json.districts) ? json.districts : []);
        const areaNames = Array.isArray(json.areas)
          ? json.areas
              .map((item: { name?: string; town?: string }) => item.town || item.name)
              .filter(Boolean)
          : [];
        const towns = Array.isArray(json.towns) ? json.towns : [];
        setAreas(Array.from(new Set([...towns, ...areaNames])));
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
            applicantRole: json.application.applicantRole || "",
            schoolName: json.application.schoolName || "",
            schoolCampus: json.application.schoolCampus || "",
            schoolCity: json.application.schoolCity || "",
            schoolDistrict: json.application.schoolDistrict || "",
            schoolArea: json.application.schoolArea || "",
            schoolAddress:
              json.application.schoolAddress ||
              json.application.schoolLocation ||
              "",
            schoolLandmark: json.application.schoolLandmark || "",
            schoolPhone: json.application.schoolPhone || "",
            schoolType: json.application.schoolType || "",
            schoolBoard: json.application.schoolBoard || "",
            schoolLevel: json.application.schoolLevel || "",
            schoolGender: json.application.schoolGender || "",
            schoolShift: json.application.schoolShift || "",
          };
          setSaved(nextSaved);
          reset({
            ...emptyForm,
            ...nextSaved,
            applicantRole: pickOption(
              nextSaved.applicantRole,
              RESEARCH_APPLICANT_ROLES,
            ),
            schoolType: pickOption(nextSaved.schoolType, RESEARCH_SCHOOL_TYPES),
            schoolBoard: pickOption(nextSaved.schoolBoard, SCHOOL_BOARDS),
            schoolLevel: pickOption(nextSaved.schoolLevel, RESEARCH_SCHOOL_LEVELS),
            schoolGender: pickOption(
              nextSaved.schoolGender,
              RESEARCH_SCHOOL_GENDERS,
            ),
            schoolShift: pickOption(nextSaved.schoolShift, RESEARCH_SCHOOL_SHIFTS),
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
        ...data,
        schoolCampus: data.schoolCampus || "",
        schoolPhone: data.schoolPhone || "",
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
        icandonate is looking for a teacher researcher for 10 days. The work is
        up to 9 hours a day. Male and female applicants can apply. Read the role
        first, then apply.
      </p>

      <div className="mt-6 rounded-2xl border border-border bg-surface px-5 py-4">
        <h2 className="font-display text-lg font-semibold text-ink">
          Teacher Researcher
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          10 days · Up to 9 hours a day · Male and female
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          This is a short research role. After you apply, you will log in or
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
            Fill in your name, contact, and the school you are connected with.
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
            <span className="label-text">Your role at the school</span>
            <select {...register("applicantRole")} className="input" defaultValue="">
              <option value="" disabled>
                Select your role
              </option>
              {RESEARCH_APPLICANT_ROLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.applicantRole && (
              <span className="error-text">{errors.applicantRole.message}</span>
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
            <span className="label-text">Campus / branch</span>
            <input
              {...register("schoolCampus")}
              className="input"
              placeholder="Main campus, North campus, or branch name"
            />
            {errors.schoolCampus && (
              <span className="error-text">{errors.schoolCampus.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">School type</span>
            <select {...register("schoolType")} className="input" defaultValue="">
              <option value="" disabled>
                Select school type
              </option>
              {RESEARCH_SCHOOL_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.schoolType && (
              <span className="error-text">{errors.schoolType.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Board</span>
            <select {...register("schoolBoard")} className="input" defaultValue="">
              <option value="" disabled>
                Select board
              </option>
              {SCHOOL_BOARDS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.schoolBoard && (
              <span className="error-text">{errors.schoolBoard.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">School level</span>
            <select {...register("schoolLevel")} className="input" defaultValue="">
              <option value="" disabled>
                Select school level
              </option>
              {RESEARCH_SCHOOL_LEVELS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.schoolLevel && (
              <span className="error-text">{errors.schoolLevel.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Boys, girls, or co-educational</span>
            <select {...register("schoolGender")} className="input" defaultValue="">
              <option value="" disabled>
                Select one
              </option>
              {RESEARCH_SCHOOL_GENDERS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.schoolGender && (
              <span className="error-text">{errors.schoolGender.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Shift</span>
            <select {...register("schoolShift")} className="input" defaultValue="">
              <option value="" disabled>
                Select shift
              </option>
              {RESEARCH_SCHOOL_SHIFTS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.schoolShift && (
              <span className="error-text">{errors.schoolShift.message}</span>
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

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">District</span>
            <input
              {...register("schoolDistrict")}
              className="input"
              placeholder="School district"
              list="career-districts"
            />
            <datalist id="career-districts">
              {districts.map((district) => (
                <option key={district} value={district} />
              ))}
            </datalist>
            {errors.schoolDistrict && (
              <span className="error-text">{errors.schoolDistrict.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Area</span>
            <input
              {...register("schoolArea")}
              className="input"
              placeholder="Area or town"
              list="career-areas"
            />
            <datalist id="career-areas">
              {areas.map((area) => (
                <option key={area} value={area} />
              ))}
            </datalist>
            {errors.schoolArea && (
              <span className="error-text">{errors.schoolArea.message}</span>
            )}
          </label>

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

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Nearby landmark</span>
            <input
              {...register("schoolLandmark")}
              className="input"
              placeholder="Mosque, market, or well-known place nearby"
            />
            {errors.schoolLandmark && (
              <span className="error-text">{errors.schoolLandmark.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">School phone</span>
            <input
              {...register("schoolPhone")}
              type="tel"
              className="input"
              placeholder="School mobile or landline, if you have it"
            />
            {errors.schoolPhone && (
              <span className="error-text">{errors.schoolPhone.message}</span>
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
