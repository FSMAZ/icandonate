"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BrandLogo } from "@/components/BrandLogo";
import { SCHOOL_BOARDS } from "@/lib/config";

const schema = z.object({
  schoolName: z.string().min(3, "Enter the complete school name"),
  address: z.string().min(5, "Enter the full address"),
  mapLocation: z.string().max(500).optional(),
  board: z.string().min(1, "Select education board"),
  classesOffered: z
    .string()
    .min(2, "List classes offered (e.g. Nursery–Class 10)"),
});

type FormData = z.infer<typeof schema>;

export default function RequestSchoolPage() {
  const router = useRouter();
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

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  }

  async function onSubmit(data: FormData) {
    setServerError("");
    const res = await fetch("/api/school-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      setServerError(json.error ?? "Could not submit request");
      return;
    }
    setDone(true);
  }

  return (
    <main className="mx-auto min-h-screen max-w-lg px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink-muted transition hover:text-wall"
        >
          <span aria-hidden>←</span>
          Back
        </button>
        <Link href="/" className="inline-block" aria-label="icandonate.com home">
          <BrandLogo size="md" />
        </Link>
      </div>
      <div className="mt-8">
        <div className="mb-3 h-1.5 w-14 rounded-full bg-gradient-to-r from-wall via-brown to-moss" />
        <h1 className="font-display text-3xl font-semibold text-wall">
          Request to add a school
        </h1>
        <p className="brand-sub">
          Tell us the school details. We review requests before adding them to
          the list.
        </p>
      </div>

      {done ? (
        <div className="panel mt-8 fade-up">
          <h2 className="font-display text-xl font-semibold text-wall">
            Request received
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Thanks. We will review your school and add it if it fits our
            local school list.
          </p>
          <Link href="/" className="btn-primary mt-5 inline-flex">
            Back home
          </Link>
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

          <p className="text-center text-sm text-ink-muted">
            <Link href="/signup" className="font-semibold text-wall underline">
              Sign up
            </Link>{" "}
            ·{" "}
            <Link href="/login" className="font-semibold text-wall underline">
              Login
            </Link>
          </p>
        </form>
      )}
    </main>
  );
}
