"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthShell } from "@/components/AuthShell";

const schema = z.object({
  email: z.string().email("Valid email required"),
});

type Form = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [serverError, setServerError] = useState("");
  const [doneMessage, setDoneMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: Form) {
    setServerError("");
    setDoneMessage("");
    setDevResetUrl("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error || "Could not send reset link");
        return;
      }
      setDoneMessage(
        json.message ||
          "If an account exists for that email, we sent a reset link.",
      );
      if (json.resetUrl) setDevResetUrl(json.resetUrl);
    } catch {
      setServerError("Network error. Please try again.");
    }
  }

  return (
    <AuthShell
      mode="login"
      title="Forgot password"
      subtitle="Enter your account email. We will send a link to set a new password."
    >
      {doneMessage ? (
        <div className="space-y-4">
          <p
            className="rounded-xl border border-moss bg-sand-deep px-3 py-3 text-sm text-moss"
            role="status"
          >
            {doneMessage}
          </p>
          {devResetUrl ? (
            <p className="break-all rounded-xl bg-sand-deep px-3 py-2 text-xs text-ink-muted">
              Dev reset link:{" "}
              <a href={devResetUrl} className="text-wall underline">
                {devResetUrl}
              </a>
            </p>
          ) : null}
          <Link href="/login" className="btn-primary inline-flex w-full justify-center">
            Back to login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Email</span>
            <input
              {...register("email")}
              type="email"
              className="input"
              placeholder="you@email.com"
              autoComplete="email"
            />
            {errors.email ? (
              <span className="error-text">{errors.email.message}</span>
            ) : null}
          </label>

          {serverError ? (
            <p className="error-text" role="alert">
              {serverError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary mt-1"
          >
            {isSubmitting ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-sm text-ink-muted">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-wall underline">
          Login
        </Link>
      </p>
    </AuthShell>
  );
}
