"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";

const schema = z.object({
  name: z.string().min(2, "Enter your name").max(80),
  email: z.string().email("Enter a valid email"),
  message: z.string().min(10, "Write a little more detail").max(2000),
});

type FormData = z.infer<typeof schema>;

export default function FeedbackPage() {
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setServerError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? "Could not send feedback");
        return;
      }
      setDone(true);
      reset();
    } catch {
      setServerError("Could not send feedback");
    }
  }

  return (
    <div className="min-h-screen text-ink">
      <LandingHeader />
      <main className="mx-auto max-w-lg px-4 pb-20 pt-[6.5rem] sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
          Feedback
        </p>
        <h1 className="mt-3 font-display text-display-lg font-semibold text-wall">
          Tell us what to improve
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-muted">
          Short notes help a lot — bugs, ideas, or something that felt unclear.
          We read every message.
        </p>

        {done ? (
          <div className="panel mt-8">
            <h2 className="font-display text-xl font-semibold text-wall">
              Thanks for writing
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Your feedback was sent. We appreciate you taking the time.
            </p>
            <button
              type="button"
              className="btn-secondary mt-5"
              onClick={() => setDone(false)}
            >
              Send another
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="panel mt-8 flex flex-col gap-4"
          >
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="label-text">Name</span>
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
              <span className="label-text">Your message</span>
              <textarea
                {...register("message")}
                className="input min-h-[140px]"
                placeholder="What should we know?"
              />
              {errors.message && (
                <span className="error-text">{errors.message.message}</span>
              )}
            </label>

            {serverError && (
              <p className="error-text" role="alert">
                {serverError}
              </p>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? "Sending…" : "Submit feedback"}
            </button>
          </form>
        )}

        <Link href="/" className="link-quiet mt-8 inline-flex">
          ← Back home
        </Link>
      </main>
      <LandingFooter />
    </div>
  );
}
