"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteShell } from "@/components/SiteShell";
import { MAIL_CONTACT, MAIL_HELLO, MAIL_HR } from "@/lib/config";

const schema = z.object({
  name: z.string().min(2, "Enter your name").max(80),
  email: z.string().email("Enter a valid email"),
  message: z.string().min(10, "Write a little more detail").max(2000),
});

type FormData = z.infer<typeof schema>;

export default function ContactPage() {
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
        body: JSON.stringify({
          ...data,
          message: `[Contact Us]\n\n${data.message}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? "Could not send message");
        return;
      }
      setDone(true);
      reset();
    } catch {
      setServerError("Could not send message");
    }
  }

  return (
    <SiteShell narrow>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
        Support
      </p>
      <h1 className="mt-3 font-display text-display-lg font-semibold text-wall">
        Contact Us
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink-muted">
        Questions about listings, verification, or volunteering? Send a message
        and we will get back to you.
      </p>
      <p className="mt-2 text-sm text-ink-soft">
        Or email{" "}
        <a
          href={`mailto:${MAIL_CONTACT}`}
          className="font-semibold text-wall underline"
        >
          {MAIL_CONTACT}
        </a>
        {" "}or{" "}
        <a
          href={`mailto:${MAIL_HELLO}`}
          className="font-semibold text-wall underline"
        >
          {MAIL_HELLO}
        </a>
        . For jobs, write to{" "}
        <a
          href={`mailto:${MAIL_HR}`}
          className="font-semibold text-wall underline"
        >
          {MAIL_HR}
        </a>
        .
      </p>

      {done ? (
        <div className="panel mt-8">
          <h2 className="font-display text-xl font-semibold text-wall">
            Message sent
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Thanks - we will reply as soon as we can.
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
            <input {...register("name")} className="input" autoComplete="name" />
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
              autoComplete="email"
            />
            {errors.email && (
              <span className="error-text">{errors.email.message}</span>
            )}
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Message</span>
            <textarea
              {...register("message")}
              rows={5}
              className="input min-h-[120px] resize-y"
              placeholder="How can we help?"
            />
            {errors.message && (
              <span className="error-text">{errors.message.message}</span>
            )}
          </label>
          {serverError ? (
            <p className="error-text" role="alert">
              {serverError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary"
          >
            {isSubmitting ? "Sending…" : "Send message"}
          </button>
        </form>
      )}

      <p className="mt-6 text-sm text-ink-muted">
        Prefer product ideas?{" "}
        <Link href="/feedback" className="font-semibold text-wall underline">
          Share feedback
        </Link>
        .
      </p>
    </SiteShell>
  );
}
