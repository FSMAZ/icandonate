"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthShell } from "@/components/AuthShell";
import { PasswordInput } from "@/components/PasswordInput";

const schema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type Form = z.infer<typeof schema>;

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";
  const [serverError, setServerError] = useState(
    token ? "" : "Reset link is missing or invalid.",
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: Form) {
    if (!token) {
      setServerError("Reset link is missing or invalid.");
      return;
    }
    setServerError("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          password: data.password,
          confirmPassword: data.confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error || "Could not update password");
        return;
      }
      router.replace("/login?reset=1");
      router.refresh();
    } catch {
      setServerError("Network error. Please try again.");
    }
  }

  return (
    <AuthShell
      mode="login"
      title="Set new password"
      subtitle="Choose a new password for your icandonate account."
    >
      {!token ? (
        <div className="space-y-4">
          <p className="error-text" role="alert">
            {serverError}
          </p>
          <Link
            href="/forgot-password"
            className="btn-primary inline-flex w-full justify-center"
          >
            Request a new link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">New password</span>
            <PasswordInput
              {...register("password")}
              placeholder="Min 8 characters"
              autoComplete="new-password"
            />
            {errors.password ? (
              <span className="error-text">{errors.password.message}</span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Confirm password</span>
            <PasswordInput
              {...register("confirmPassword")}
              placeholder="Repeat password"
              autoComplete="new-password"
            />
            {errors.confirmPassword ? (
              <span className="error-text">
                {errors.confirmPassword.message}
              </span>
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
            {isSubmitting ? "Saving…" : "Update password"}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-sm text-ink-muted">
        <Link href="/login" className="font-semibold text-wall underline">
          Back to login
        </Link>
      </p>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center muted">
          Loading…
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
