"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteShell } from "@/components/SiteShell";
import { SCHOOL_BOARDS } from "@/lib/config";

const schema = z.object({
  schoolName: z.string().min(3, "Enter the complete school name"),
  address: z.string().min(5, "Enter the full address"),
  mapLocation: z.string().max(500).optional(),
  board: z.string().min(1, "Select education board"),
  classesOffered: z
    .string()
    .min(2, "List classes offered (e.g. Nursery-Class 10)"),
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
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { board: "", mapLocation: "" },
  });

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
          Request to add a school
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          Cannot find your school in the list? Send the details below. Our team
          reviews every request before it appears in listings and assist forms.
        </p>
        <ol className="mt-5 grid gap-2 text-sm text-ink-muted sm:grid-cols-3">
          {[
            "Share full school name, address, board, and classes",
            "We check for duplicates and verify the location",
            "Once approved, it appears in the school dropdown",
          ].map((step, i) => (
            <li
              key={step}
              className="rounded-xl border border-border bg-surface px-3 py-2.5"
            >
              <span className="font-semibold text-moss">{i + 1}.</span> {step}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-ink-soft">
          Tip: use the official name (as on fee challans) and a clear area
          address so other parents can find it quickly.
        </p>
      </div>

      {done ? (
        <div className="panel mt-8 fade-up">
          <h2 className="font-display text-xl font-semibold text-wall">
            Request received
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Thanks. We will review your school and add it if it fits our local
            school list.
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
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Complete school name</span>
            <input
              {...register("schoolName")}
              className="input"
              placeholder="e.g. APSACS - Example Campus"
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
            <span className="label-text">Education board</span>
            <select {...register("board")} className="input">
              <option value="">Select board</option>
              {SCHOOL_BOARDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            {errors.board && (
              <span className="error-text">{errors.board.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Classes offered</span>
            <textarea
              {...register("classesOffered")}
              className="input min-h-[72px]"
              placeholder="e.g. Playgroup to Class 10, O Levels"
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
