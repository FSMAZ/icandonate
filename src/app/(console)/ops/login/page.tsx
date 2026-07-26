"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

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
    <div className="flex min-h-screen items-center justify-center bg-[#14100c] px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#1c1610] p-6 shadow-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c4a574]">
          icandonate · operations
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold text-[#f3ebe0]">
          Console login
        </h1>
        <p className="mt-2 text-sm text-[#f3ebe0]/70">
          Separate from the public site. Staff access only.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <label className="flex flex-col gap-1.5 text-sm text-[#f3ebe0]/90">
            Email
            <input
              type="email"
              autoComplete="username"
              className="rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-[#f3ebe0] outline-none ring-[#c4a574] focus:ring-2"
              {...register("email")}
            />
            {errors.email ? (
              <span className="text-xs text-red-300">{errors.email.message}</span>
            ) : null}
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-[#f3ebe0]/90">
            Password
            <input
              type="password"
              autoComplete="current-password"
              className="rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-[#f3ebe0] outline-none ring-[#c4a574] focus:ring-2"
              {...register("password")}
            />
            {errors.password ? (
              <span className="text-xs text-red-300">
                {errors.password.message}
              </span>
            ) : null}
          </label>

          {serverError ? (
            <p className="rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-200">
              {serverError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#c4a574] px-4 py-2.5 text-sm font-semibold text-[#14100c] transition hover:bg-[#d4b584] disabled:opacity-60"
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
        <div className="flex min-h-screen items-center justify-center bg-[#14100c] text-[#f3ebe0]/70">
          Loading…
        </div>
      }
    >
      <OpsLoginForm />
    </Suspense>
  );
}
