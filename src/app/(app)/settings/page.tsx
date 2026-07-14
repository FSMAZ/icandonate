"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z
    .string()
    .regex(/^03\d{9}$/, "Phone must be Pakistani format: 03XXXXXXXXX"),
  address: z.string().max(500).optional(),
});

type ProfileForm = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
  });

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
        reset({
          name: json.user.name,
          phone: json.user.phone,
          address: json.user.address ?? "",
        });
      } catch {
        setError("Failed to load settings");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [reset]);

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
    setMessage("Profile updated.");
  }

  async function deleteAccount() {
    const ok = window.confirm(
      "Delete your account? Listings will be removed; message history is kept soft-deleted. This cannot be undone from the app."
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
        <h1 className="font-display text-3xl font-semibold text-wall">
          Settings
        </h1>
        <p className="brand-sub">Update your profile details.</p>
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
            <input {...register("phone")} className="input" type="tel" />
            {errors.phone && (
              <span className="error-text">{errors.phone.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Address</span>
            <textarea
              {...register("address")}
              rows={3}
              className="input min-h-[88px] resize-y"
              placeholder="Optional meetup address for your profile"
            />
            <span className="text-xs text-ink-soft">
              Stored on your profile. Public reveal still controlled by global
              REVEAL_CONTACT_IN_LIST (currently false).
            </span>
            {errors.address && (
              <span className="error-text">{errors.address.message}</span>
            )}
          </label>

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
          Message rows stay for history integrity. Hard-delete is a pre-launch
          product decision.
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
