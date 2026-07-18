"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteShell } from "@/components/SiteShell";

const schema = z.object({
  name: z.string().min(2, "Enter your name").max(80),
  email: z.string().email("Enter a valid email"),
  phone: z
    .string()
    .regex(/^3\d{9}$/, "Enter 10 digits starting with 3 (without 0)"),
  city: z.string().min(2, "Enter your city").max(80),
  area: z.string().min(2, "Enter your area").max(120),
  hoursPerWeek: z.enum(["1-3", "4-6", "7-10", "10+"], {
    message: "Select weekly time",
  }),
  mode: z.enum(["on_ground", "digital", "both"], {
    message: "Select how you can help",
  }),
  notes: z.string().max(1000).optional(),
});

type FormData = z.infer<typeof schema>;

export default function VolunteerPage() {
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
      hoursPerWeek: undefined,
      mode: undefined,
      notes: "",
    },
  });

  async function onSubmit(data: FormData) {
    setServerError("");
    try {
      const res = await fetch("/api/volunteer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? "Could not submit form");
        return;
      }
      setDone(true);
      reset();
    } catch {
      setServerError("Could not submit form");
    }
  }

  return (
    <SiteShell narrow>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
        Volunteer
      </p>
      <h1 className="mt-3 font-display text-display-lg font-semibold text-wall">
        Become a volunteer
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink-muted">
        Help grow local book sharing in Karachi. Tell us how much time you can
        give and whether you prefer on-ground or digital work.
      </p>

      {done ? (
        <div className="panel mt-8">
          <h2 className="font-display text-xl font-semibold text-wall">
            Thanks for volunteering
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            We received your details and will reach out when there is a fit.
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

          <div className="grid gap-4 sm:grid-cols-2">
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

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="label-text">Area</span>
              <input
                {...register("area")}
                className="input"
                placeholder="e.g. Gulshan, Malir Cantt"
              />
              {errors.area && (
                <span className="error-text">{errors.area.message}</span>
              )}
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">
              How much time can you give in a week?
            </span>
            <select {...register("hoursPerWeek")} className="input">
              <option value="">Select hours</option>
              <option value="1-3">1-3 hours</option>
              <option value="4-6">4-6 hours</option>
              <option value="7-10">7-10 hours</option>
              <option value="10+">10+ hours</option>
            </select>
            {errors.hoursPerWeek && (
              <span className="error-text">{errors.hoursPerWeek.message}</span>
            )}
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="label-text text-sm">How can you help?</legend>
            <label className="choice">
              <input type="radio" value="on_ground" {...register("mode")} />
              <span className="text-base">On ground</span>
            </label>
            <label className="choice">
              <input type="radio" value="digital" {...register("mode")} />
              <span className="text-base">Digital</span>
            </label>
            <label className="choice">
              <input type="radio" value="both" {...register("mode")} />
              <span className="text-base">Both</span>
            </label>
            {errors.mode && (
              <span className="error-text">{errors.mode.message}</span>
            )}
          </fieldset>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Anything else? (optional)</span>
            <textarea
              {...register("notes")}
              rows={3}
              className="input min-h-[88px] resize-y"
              placeholder="Skills, preferred days, or how you want to help"
            />
            {errors.notes && (
              <span className="error-text">{errors.notes.message}</span>
            )}
          </label>

          {serverError && (
            <p className="error-text" role="alert">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary mt-1"
          >
            {isSubmitting ? "Sending…" : "Submit interest"}
          </button>
        </form>
      )}
    </SiteShell>
  );
}
