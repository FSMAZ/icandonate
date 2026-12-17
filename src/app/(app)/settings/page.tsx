"use client";

import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CONTACT_PRIORITIES,
  EMAIL_FREQUENCIES,
  type ContactChannel,
} from "@/lib/config";
import { AreaSelect } from "@/components/AreaSchoolSelect";

function nationalFromStored(phone: string) {
  const raw = phone.replace(/[\s-]/g, "");
  if (raw.startsWith("+92")) return raw.slice(3);
  if (raw.startsWith("92") && raw.length >= 12) return raw.slice(2);
  if (raw.startsWith("0")) return raw.slice(1);
  return raw;
}

const contactValues = CONTACT_PRIORITIES.map((c) => c.value) as [
  ContactChannel,
  ...ContactChannel[],
];

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z
    .string()
    .regex(/^3\d{9}$/, "Enter 10 digits starting with 3 (without 0)"),
  emailFrequency: z.enum(["daily", "weekly"]),
  contactPriority: z
    .array(z.enum(contactValues))
    .min(1, "Select at least one contact option"),
  primaryAreaId: z.string().min(1, "Select your area"),
});

type ProfileForm = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const { update } = useSession();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      emailFrequency: "weekly",
      contactPriority: ["message_only"],
      primaryAreaId: "",
    },
  });

  const selectedContacts = watch("contactPriority") ?? [];

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/settings");
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "Failed to load settings");
          return;
        }
        setEmail(json.user.email);
        const channels = Array.isArray(json.user.contactPriority)
          ? json.user.contactPriority
          : ["message_only"];
        reset({
          name: json.user.name,
          phone: nationalFromStored(json.user.phone || ""),
          emailFrequency: json.user.emailFrequency || "weekly",
          contactPriority: channels,
          primaryAreaId: json.user.primaryAreaId || "",
        });
      } catch {
        setError("Failed to load settings");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [reset]);

  function toggleContact(value: ContactChannel) {
    const current = selectedContacts;
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setValue("contactPriority", next, { shouldValidate: true, shouldDirty: true });
  }

  async function onSubmit(data: ProfileForm) {
    setMessage("");
    setError("");
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Could not save");
      return;
    }
    setMessage("Settings updated. Your area will be used across the app.");
    await update();
  }

  async function deleteAccount() {
    const ok = window.confirm(
      "Delete your account? Listings will be removed; message history is kept soft-deleted. This cannot be undone from the app.",
    );
    if (!ok) return;

    setDeleting(true);
    setError("");
    try {
      const res = await fetch("/api/settings", { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not delete account");
        return;
      }
      await signOut({ callbackUrl: "/" });
    } catch {
      setError("Could not delete account");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="page max-w-lg">
      <div className="fade-up">
        <div className="mb-3 h-1.5 w-14 rounded-full bg-gradient-to-r from-wall via-brown to-moss" />
        <h1 className="page-title">Settings</h1>
        <p className="brand-sub">Profile, area, email, and contact preferences.</p>
      </div>

      {loading ? (
        <p className="mt-8 muted">Loading…</p>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="panel mt-8 flex flex-col gap-4 fade-up-delay"
        >
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Email</span>
            <input
              value={email}
              disabled
              className="input opacity-70"
              readOnly
            />
            <span className="text-xs text-ink-soft">
              Email is tied to login and cannot be changed here.
            </span>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Name</span>
            <input {...register("name")} className="input" />
            {errors.name && (
              <span className="error-text">{errors.name.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Phone</span>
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
                className="input"
                type="tel"
                placeholder="3XXXXXXXXX"
                inputMode="numeric"
              />
            </div>
            {errors.phone && (
              <span className="error-text">{errors.phone.message}</span>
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
          <p className="-mt-2 text-xs text-ink-soft">
            Used automatically for listings filters, books, fee requests, and
            volunteer forms.
          </p>

          <fieldset className="flex flex-col gap-2">
            <legend className="label-text">Email frequency</legend>
            <p className="text-xs text-ink-soft">
              How often you want update emails from icandonate.
            </p>
            <div className="mt-1 flex flex-col gap-2">
              {EMAIL_FREQUENCIES.map((opt) => (
                <label key={opt.value} className="choice">
                  <input
                    type="radio"
                    value={opt.value}
                    {...register("emailFrequency")}
                  />
                  <span className="font-medium">{opt.label}</span>
                </label>
              ))}
            </div>
            {errors.emailFrequency && (
              <span className="error-text">
                {errors.emailFrequency.message}
              </span>
            )}
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="label-text">Contact priority</legend>
            <p className="text-xs text-ink-soft">
              What other members see when they tap Contact on your listing. Select
              one or more.
            </p>
            <div className="mt-1 flex flex-col gap-2">
              {CONTACT_PRIORITIES.map((opt) => {
                const checked = selectedContacts.includes(opt.value);
                return (
                  <label key={opt.value} className="choice">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleContact(opt.value)}
                    />
                    <span className="font-medium">{opt.label}</span>
                  </label>
                );
              })}
            </div>
            {errors.contactPriority && (
              <span className="error-text">
                {errors.contactPriority.message}
              </span>
            )}
          </fieldset>

          {message && <p className="text-sm text-moss">{message}</p>}
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary mt-2"
          >
            {isSubmitting ? "Saving…" : "Save changes"}
          </button>
        </form>
      )}

      <section className="panel mt-8 border-danger/40 fade-up-delay-2">
        <h2 className="font-display text-lg font-semibold text-danger">
          Danger zone
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          Soft-delete: your listings are marked removed and login is blocked.
          Message rows stay for history integrity.
        </p>
        <button
          type="button"
          onClick={deleteAccount}
          disabled={deleting}
          className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl border border-danger bg-surface px-4 py-3 text-base font-semibold text-danger transition hover:bg-danger hover:text-sand disabled:opacity-60"
        >
          {deleting ? "Deleting…" : "Delete my account"}
        </button>
      </section>
    </main>
  );
}
