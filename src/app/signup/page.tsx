"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthShell } from "@/components/AuthShell";
import {
  AuthDivider,
  GoogleSignInButton,
} from "@/components/GoogleSignInButton";
import { PasswordInput } from "@/components/PasswordInput";

const signupSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Valid email required"),
    phone: z
      .string()
      .regex(/^3\d{9}$/, "Enter 10 digits starting with 3 (without 0)"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignupForm = z.infer<typeof signupSchema>;

function safeNextPath(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "";
  return raw;
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const loginHref = nextPath
    ? `/login?next=${encodeURIComponent(nextPath)}`
    : "/login";
  const [serverError, setServerError] = useState("");
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [signedEmail, setSignedEmail] = useState("");
  const [emailSent, setEmailSent] = useState(true);
  const [resendNote, setResendNote] = useState("");
  const [resending, setResending] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
  });

  async function onSubmit(data: SignupForm) {
    setServerError("");
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const json = await res.json();

    if (!res.ok) {
      setServerError(json.error ?? "Signup failed");
      return;
    }

    setSignedEmail(data.email.toLowerCase().trim());
    setEmailSent(Boolean(json.emailSent));
    setWelcomeOpen(true);
  }

  return (
    <AuthShell
      mode="signup"
      title="Create your account"
      subtitle="Join for school-local books and verified Assist. Sign up with Google or email, then verify once and you are in."
    >
      <GoogleSignInButton
        label="Sign up with Google"
        callbackUrl={nextPath || "/dashboard"}
      />
      <AuthDivider />

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Field label="Name" error={errors.name?.message}>
          <input
            {...register("name")}
            className="input"
            placeholder="Your name"
            autoComplete="name"
          />
        </Field>

        <Field label="Email" error={errors.email?.message}>
          <input
            {...register("email")}
            type="email"
            className="input"
            placeholder="you@email.com"
            autoComplete="email"
          />
        </Field>

        <Field label="Phone" error={errors.phone?.message}>
          <div className="flex gap-2">
            <div
              className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-border bg-sand-deep px-3 text-sm font-semibold text-ink"
              aria-hidden
            >
              <span className="text-base">🇵🇰</span>
              <span>+92</span>
            </div>
            <input
              {...register("phone")}
              type="tel"
              className="input"
              placeholder="3XXXXXXXXX"
              autoComplete="tel-national"
              inputMode="numeric"
            />
          </div>
          <span className="text-xs text-ink-soft">
            Pakistan only · enter mobile without leading 0
          </span>
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <PasswordInput
            {...register("password")}
            placeholder="Min 8 characters"
            autoComplete="new-password"
          />
        </Field>

        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          <PasswordInput
            {...register("confirmPassword")}
            placeholder="Repeat password"
            autoComplete="new-password"
          />
        </Field>

        {serverError && (
          <p className="error-text" role="alert">
            {serverError}
          </p>
        )}

        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>

        <ol className="mt-1 space-y-1.5 rounded-xl border border-border bg-sand-deep/50 px-3 py-3 text-xs text-ink-muted">
          <li>
            <span className="font-semibold text-ink">1.</span> Create account
          </li>
          <li>
            <span className="font-semibold text-ink">2.</span> Verify email link
          </li>
          <li>
            <span className="font-semibold text-ink">3.</span> Login and start
            Books or Assist
          </li>
        </ol>

        <p className="text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <Link href={loginHref} className="font-semibold text-wall underline">
            Login
          </Link>
        </p>
      </form>

      {welcomeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <h2 className="text-xl font-bold tracking-tight text-wall">
              Welcome to icandonate
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {emailSent ? (
                <>
                  We sent a verification link to{" "}
                  <span className="font-semibold text-ink">{signedEmail}</span>.
                  Open that email and tap the link to activate your account,
                  then log in. Check Spam if it is not in your inbox.
                </>
              ) : (
                <>
                  Your account was created, but the verification email to{" "}
                  <span className="font-semibold text-ink">{signedEmail}</span>{" "}
                  could not be sent. Please try again in a few minutes.
                </>
              )}
            </p>
            {!emailSent ? (
              <button
                type="button"
                className="btn-secondary mt-4 w-full"
                disabled={resending}
                onClick={async () => {
                  setResendNote("");
                  setResending(true);
                  try {
                    const res = await fetch("/api/auth/resend-verification", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: signedEmail }),
                    });
                    const json = await res.json();
                    if (!res.ok) {
                      setResendNote(
                        json.error ?? "Could not send the verification email",
                      );
                      return;
                    }
                    setEmailSent(true);
                    setResendNote(json.message ?? "Verification email sent.");
                  } catch {
                    setResendNote("Could not send the verification email");
                  } finally {
                    setResending(false);
                  }
                }}
              >
                {resending ? "Sending…" : "Send the email again"}
              </button>
            ) : null}
            {resendNote ? (
              <p className="mt-3 text-sm text-ink-muted" role="status">
                {resendNote}
              </p>
            ) : null}
            <button
              type="button"
              className="btn-primary mt-5 w-full"
              onClick={() =>
                router.replace(
                  nextPath
                    ? `/login?verify=sent&next=${encodeURIComponent(nextPath)}`
                    : "/login?verify=sent",
                )
              }
            >
              Go to login
            </button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="label-text">{label}</span>
      {children}
      {error && <span className="error-text">{error}</span>}
    </label>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center muted">
          Loading…
        </main>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
