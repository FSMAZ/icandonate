"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthShell } from "@/components/AuthShell";
import {
  AuthDivider,
  GoogleSignInButton,
} from "@/components/GoogleSignInButton";

const signupSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Valid email required"),
    phone: z
      .string()
      .regex(/^03\d{9}$/, "Phone must be Pakistani format: 03XXXXXXXXX"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignupForm = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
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

    // Auto-login after signup for smoother UX
    const login = await signIn("credentials", {
      email: data.email.toLowerCase().trim(),
      password: data.password,
      redirect: false,
      callbackUrl: "/dashboard",
    });

    if (login?.ok) {
      router.replace("/dashboard");
      router.refresh();
      return;
    }

    router.push("/login?registered=1");
  }

  return (
    <AuthShell
      title="Join icandonate"
      subtitle="Sign up with Google or email in under a minute."
    >
      <GoogleSignInButton label="Sign up with Google" />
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
          <input
            {...register("phone")}
            type="tel"
            className="input"
            placeholder="Phone number (03XXXXXXXXX)"
            autoComplete="tel"
          />
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <input
            {...register("password")}
            type="password"
            className="input"
            placeholder="Min 8 characters"
            autoComplete="new-password"
          />
        </Field>

        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          <input
            {...register("confirmPassword")}
            type="password"
            className="input"
            placeholder="Repeat password"
            autoComplete="new-password"
          />
        </Field>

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
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-wall underline">
          Login
        </Link>
      </p>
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
