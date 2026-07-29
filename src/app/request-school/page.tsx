"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteShell } from "@/components/SiteShell";

const INSTITUTION_TYPES = [
  {
    value: "school",
    label: "School",
    nameLabel: "Complete school name",
    namePlaceholder: "e.g. APSACS - Example Campus",
    detailLabel: "Classes offered",
    detailPlaceholder: "e.g. Playgroup to Class 10, O Levels",
    tip: "Use the official name (as on fee challans) and a clear area address.",
  },
  {
    value: "college",
    label: "College",
    nameLabel: "Complete college name",
    namePlaceholder: "e.g. Government Degree College - Example",
    detailLabel: "Programs / departments",
    detailPlaceholder: "e.g. Intermediate, BCom, BA",
    tip: "Share the official campus name and main programs offered.",
  },
  {
    value: "university",
    label: "University",
    nameLabel: "Complete university name",
    namePlaceholder: "e.g. Example University - Main Campus",
    detailLabel: "Faculties / programs",
    detailPlaceholder: "e.g. Engineering, Business, Medicine",
    tip: "Include campus name if the university has more than one site.",
  },
  {
    value: "institute",
    label: "Institute",
    nameLabel: "Complete institute name",
    namePlaceholder: "e.g. Example Technical Institute",
    detailLabel: "Courses / programs",
    detailPlaceholder: "e.g. Diploma courses, short certifications",
    tip: "Use the registered institute name and main courses taught.",
  },
] as const;

type InstitutionType = (typeof INSTITUTION_TYPES)[number]["value"];

const schema = z.object({
  institutionType: z.enum(["school", "college", "university", "institute"]),
  schoolName: z.string().min(3, "Enter the complete name"),
  address: z.string().min(5, "Enter the full address"),
  mapLocation: z.string().max(500).optional(),
  classesOffered: z.string().min(2, "Add the details for this type"),
});

type FormData = z.infer<typeof schema>;

export default function RequestSchoolPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      institutionType: "school",
      mapLocation: "",
      schoolName: "",
      address: "",
      classesOffered: "",
    },
  });

  const institutionType = watch("institutionType") as InstitutionType;
  const meta = useMemo(
    () =>
      INSTITUTION_TYPES.find((t) => t.value === institutionType) ??
      INSTITUTION_TYPES[0],
    [institutionType],
  );

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(
        `/login?next=${encodeURIComponent("/request-school")}`,
      );
    }
  }, [status, router]);

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/listings");
  }

  async function onSubmit(data: FormData) {
    setServerError("");
    try {
      const res = await fetch("/api/school-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? "Could not submit request");
        return;
      }
      setDone(true);
    } catch {
      setServerError("Could not submit request");
    }
  }

  if (status === "loading" || status === "unauthenticated" || !session?.user) {
    return (
      <SiteShell narrow>
        <p className="muted">Checking login…</p>
      </SiteShell>
    );
  }

  return (
    <SiteShell narrow>
      <button
        type="button"
        onClick={goBack}
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink-muted transition hover:text-wall"
      >
        <span aria-hidden>←</span>
        Back
      </button>

      <div className="mt-6">
        <div className="mb-3 h-1.5 w-14 rounded-full bg-gradient-to-r from-wall via-brown to-moss" />
        <h1 className="font-display text-display-lg font-semibold text-wall">
          Request to add
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          Cannot find your school, college, university, or institute? Choose the
          type and send details. Our team reviews every request before it
          appears in listings and assist forms.
        </p>
        <ol className="mt-5 grid gap-2 text-sm text-ink-muted sm:grid-cols-3">
          {[
            "Pick the type and share full official details",
            "We check for duplicates and verify the location",
            "Once approved, it appears in the dropdown",
          ].map((step, i) => (
            <li
              key={step}
              className="rounded-xl border border-border bg-surface px-3 py-2.5"
            >
              <span className="font-semibold text-moss">{i + 1}.</span> {step}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-ink-soft">{meta.tip}</p>
      </div>

      {done ? (
        <div className="panel mt-8 fade-up">
          <h2 className="font-display text-xl font-semibold text-wall">
            Request received
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Thanks. We will review your request and add it if it fits our local
            list.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => router.push("/books")}
              className="btn-primary"
            >
              Back to new listing
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="btn-secondary"
            >
              Dashboard
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="panel mt-8 flex flex-col gap-4 fade-up"
        >
          <fieldset>
            <legend className="label-text mb-2">What are you adding?</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {INSTITUTION_TYPES.map((type) => (
                <label
                  key={type.value}
                  className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                    institutionType === type.value
                      ? "border-wall bg-wall/10 text-wall"
                      : "border-border bg-surface text-ink hover:border-wall/40"
                  }`}
                >
                  <input
                    type="radio"
                    value={type.value}
                    className="sr-only"
                    {...register("institutionType")}
                  />
                  {type.label}
                </label>
              ))}
            </div>
            {errors.institutionType ? (
              <span className="error-text mt-1.5 block">
                {errors.institutionType.message}
              </span>
            ) : null}
          </fieldset>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">{meta.nameLabel}</span>
            <input
              {...register("schoolName")}
              className="input"
              placeholder={meta.namePlaceholder}
            />
            {errors.schoolName && (
              <span className="error-text">{errors.schoolName.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Address</span>
            <textarea
              {...register("address")}
              className="input min-h-[88px]"
              placeholder="Full address"
            />
            {errors.address && (
              <span className="error-text">{errors.address.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Map location (optional)</span>
            <input
              {...register("mapLocation")}
              className="input"
              placeholder="Google Maps link or landmark"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">{meta.detailLabel}</span>
            <textarea
              {...register("classesOffered")}
              className="input min-h-[72px]"
              placeholder={meta.detailPlaceholder}
            />
            {errors.classesOffered && (
              <span className="error-text">
                {errors.classesOffered.message}
              </span>
            )}
          </label>

          {serverError && (
            <p className="error-text" role="alert">
              {serverError}
            </p>
          )}

          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? "Submitting…" : "Submit request"}
          </button>
        </form>
      )}
    </SiteShell>
  );
}
