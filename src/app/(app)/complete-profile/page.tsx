"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { z } from "zod";
import { AreaSelect } from "@/components/AreaSchoolSelect";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z
    .string()
    .regex(/^3\d{9}$/, "Enter 10 digits starting with 3 (without 0)"),
  primaryAreaId: z.string().min(1, "Select your area"),
});

type FormData = z.infer<typeof schema>;

function nationalFromStored(phone: string) {
  const raw = phone.replace(/[\s-]/g, "");
  if (raw.startsWith("+92")) return raw.slice(3);
  if (raw.startsWith("92") && raw.length >= 12) return raw.slice(2);
  if (raw.startsWith("0")) return raw.slice(1);
  return raw;
}

export default function CompleteProfilePage() {
  const router = useRouter();
  const { data: session, update, status } = useSession();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", phone: "", primaryAreaId: "" },
  });

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user?.needsPhone) {
      router.replace("/dashboard");
      return;
    }
    async function load() {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        const json = await res.json();
        if (res.ok && json.user) {
          reset({
            name: json.user.name || session?.user?.name || "",
            phone: nationalFromStored(json.user.phone || ""),
            primaryAreaId: json.user.primaryAreaId || "",
          });
        } else {
          reset({
            name: session?.user?.name || "",
            phone: "",
            primaryAreaId: "",
          });
        }
      } catch {
        reset({
          name: session?.user?.name || "",
          phone: "",
          primaryAreaId: "",
        });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [status, session?.user?.needsPhone, session?.user?.name, reset, router]);

  async function onSubmit(data: FormData) {
    setError("");
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.name,
        phone: data.phone,
        primaryAreaId: data.primaryAreaId,
        emailFrequency: "weekly",
        contactPriority: ["message_only"],
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "Could not save profile");
      return;
    }
    await update();
    router.replace("/dashboard");
    router.refresh();
  }

  if (status === "loading" || loading) {
    return <main className="page muted">Loading…</main>;
  }

  return (
    <main className="page max-w-lg">
      <div className="fade-up">
        <div className="mb-3 h-1.5 w-14 rounded-full bg-gradient-to-r from-wall via-brown to-moss" />
        <h1 className="page-title">Complete your profile</h1>
        <p className="brand-sub">
          Add your phone and area once - then your dashboard opens. Neighbours
          use this to coordinate meetups safely.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="panel mt-8 flex flex-col gap-4 fade-up-delay"
      >
        {session?.user?.email ? (
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Email</span>
            <input
              value={session.user.email}
              disabled
              readOnly
              className="input opacity-70"
            />
          </label>
        ) : null}

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label-text">Name</span>
          <input {...register("name")} className="input" autoComplete="name" />
          {errors.name ? (
            <span className="error-text">{errors.name.message}</span>
          ) : null}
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
              className="input"
              placeholder="3XXXXXXXXX"
              inputMode="numeric"
              autoComplete="tel-national"
            />
          </div>
          {errors.phone ? (
            <span className="error-text">{errors.phone.message}</span>
          ) : (
            <span className="text-xs text-ink-soft">
              Pakistan mobile without leading 0
            </span>
          )}
        </label>

        <Controller
          name="primaryAreaId"
          control={control}
          render={({ field }) => (
            <AreaSelect
              value={field.value}
              onChange={field.onChange}
              error={errors.primaryAreaId?.message}
            />
          )}
        />

        {error ? (
          <p className="error-text" role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save and continue"}
        </button>
      </form>
    </main>
  );
}
