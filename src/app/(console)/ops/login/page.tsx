"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BrandLogo } from "@/components/BrandLogo";
import { PasswordInput } from "@/components/PasswordInput";

const schema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(1, "Password is required"),
});

type Form = z.infer<typeof schema>;

function OpsLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [serverError, setServerError] = useState(
    searchParams.get("error") === "forbidden"
      ? "Admin access required. Sign in with an operations account."
      : "",
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: Form) {
    setServerError("");
    const result = await signIn("admin-credentials", {
      email: data.email.toLowerCase().trim(),
      password: data.password,
      redirect: false,
      callbackUrl: "/admin",
    });

    if (!result || result.error) {
      setServerError("Invalid operations credentials");
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="panel w-full max-w-sm">
        <BrandLogo size="sm" />
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-moss">
          Operations console
        </p>
        <h1 className="page-title mt-1">Staff login</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Separate from the public site. Staff access only.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Email</span>
            <input
              type="email"
              autoComplete="username"
              className="input"
              {...register("email")}
            />
            {errors.email ? (
              <span className="error-text">{errors.email.message}</span>
            ) : null}
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Password</span>
            <PasswordInput
              autoComplete="current-password"
              {...register("password")}
            />
            {errors.password ? (
              <span className="error-text">{errors.password.message}</span>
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
            className="btn-primary w-full"
          >
            {isSubmitting ? "Signing in…" : "Enter console"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function OpsLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-sm px-4 py-16 text-ink-muted">
          Loading…
        </main>
      }
    >
      <OpsLoginForm />
    </Suspense>
  );
}
