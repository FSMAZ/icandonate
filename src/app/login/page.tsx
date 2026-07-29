"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { getSession, signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthShell } from "@/components/AuthShell";
import {
  AuthDivider,
  GoogleSignInButton,
} from "@/components/GoogleSignInButton";
import { PasswordInput } from "@/components/PasswordInput";

const loginSchema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

const ERROR_MAP: Record<string, string> = {
  OAuthAccountNotLinked:
    "This email is already registered. Login with email/password, or use the same Google account.",
  OAuthSignin: "Could not start Google sign-in. Check Google credentials.",
  OAuthCallback: "Google callback failed. Check redirect URI in Google Cloud.",
  AccessDenied: "Access denied. Try another account.",
  Configuration:
    "Auth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env",
  CredentialsSignin: "Invalid email or password",
  EMAIL_NOT_VERIFIED:
    "Please verify your email first. Check your inbox for the verification link.",
  Default: "Could not sign in. Please try again.",
};

function safeNextPath(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  // Admin console has its own login - never deep-link from public auth.
  if (raw.startsWith("/admin") || raw.startsWith("/ops")) return "/dashboard";
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered") === "1";
  const verify = searchParams.get("verify");
  const authError = searchParams.get("error");
  const resetOk = searchParams.get("reset") === "1";
  const nextPath = safeNextPath(searchParams.get("next"));
  const [serverError, setServerError] = useState(
    authError ? ERROR_MAP[authError] || ERROR_MAP.Default : ""
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginForm) {
    setServerError("");

    try {
      const result = await signIn("credentials", {
        email: data.email.toLowerCase().trim(),
        password: data.password,
        redirect: false,
        callbackUrl: nextPath,
      });

      if (!result) {
        setServerError("Login failed. Please try again.");
        return;
      }

      if (result.error) {
        if (
          result.error === "CredentialsSignin" ||
          result.error === "EMAIL_NOT_VERIFIED"
        ) {
          try {
            const check = await fetch("/api/auth/verify-status", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: data.email }),
            });
            const statusJson = await check.json();
            if (statusJson.status === "unverified") {
              setServerError(ERROR_MAP.EMAIL_NOT_VERIFIED);
              return;
            }
          } catch {
            // fall through
          }
        }
        setServerError(ERROR_MAP[result.error] || ERROR_MAP.Default);
        return;
      }

      const session = await getSession();
      if (!session?.user) {
        setServerError("Session could not be created. Please try again.");
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setServerError("Network error. Is the server running?");
    }
  }

  return (
    <AuthShell
      mode="login"
      title="Welcome back"
      subtitle="Login to manage Books and Assist - your listings, messages, and verified help in one place."
    >
      {resetOk && (
        <p className="mb-4 rounded-xl border border-moss bg-sand-deep px-3 py-2 text-sm text-moss">
          Password updated. You can log in with your new password.
        </p>
      )}
      {verify === "sent" && (
        <p className="mb-4 rounded-xl border border-moss bg-sand-deep px-3 py-2 text-sm text-moss">
          Check your email and click the verification link, then log in.
        </p>
      )}
      {verify === "ok" && (
        <p className="mb-4 rounded-xl border border-moss bg-sand-deep px-3 py-2 text-sm text-moss">
          Email verified. You can log in now.
        </p>
      )}
      {(verify === "invalid" || verify === "missing") && (
        <p className="mb-4 rounded-xl border border-danger/40 bg-sand-deep px-3 py-2 text-sm text-danger">
          Verification link is invalid or expired. Sign up again or contact
          support.
        </p>
      )}
      {registered && verify !== "ok" && verify !== "sent" && (
        <p className="mb-4 rounded-xl border border-moss bg-sand-deep px-3 py-2 text-sm text-moss">
          Account created. Please log in.
        </p>
      )}

      <GoogleSignInButton label="Continue with Google" callbackUrl={nextPath} />
      <AuthDivider />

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
          {errors.email && (
            <span className="error-text">{errors.email.message}</span>
          )}
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label-text">Password</span>
          <PasswordInput
            {...register("password")}
            placeholder="Your password"
            autoComplete="current-password"
          />
          {errors.password && (
            <span className="error-text">{errors.password.message}</span>
          )}
          <Link
            href="/forgot-password"
            className="mt-1 self-end text-xs font-semibold text-wall underline"
          >
            Forgot password?
          </Link>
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
          {isSubmitting ? "Logging in…" : "Login with email"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-ink-muted">
        New here?{" "}
        <Link
          href={
            nextPath !== "/dashboard"
              ? `/signup?next=${encodeURIComponent(nextPath)}`
              : "/signup"
          }
          className="font-semibold text-wall underline"
        >
          Create account
        </Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center muted">
          Loading…
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
