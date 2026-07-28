"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AreaSelect } from "@/components/AreaSchoolSelect";
import { SiteShell } from "@/components/SiteShell";
import { LISTING_CITY } from "@/lib/config";

function nationalFromStored(phone: string) {
  const raw = phone.replace(/[\s-]/g, "");
  if (raw.startsWith("+92")) return raw.slice(3);
  if (raw.startsWith("92") && raw.length >= 12) return raw.slice(2);
  if (raw.startsWith("0")) return raw.slice(1);
  return raw;
}

const schema = z.object({
  name: z.string().min(2, "Enter your name").max(80),
  email: z.string().email("Enter a valid email"),
  phone: z
    .string()
    .regex(/^3\d{9}$/, "Enter 10 digits starting with 3 (without 0)"),
  city: z.string().min(2, "Enter your city").max(80),
  areaId: z.string().min(1, "Select your area"),
  address: z.string().max(200).optional(),
  hoursPerWeek: z.enum(["1-3", "4-6", "7-10", "10+"], {
    message: "Select weekly time",
  }),
  mode: z.enum(["on_ground", "digital", "both"], {
    message: "Select how you can help",
  }),
  notes: z.string().max(1000).optional(),
});

type FormData = z.infer<typeof schema>;

export default function VolunteerPage() {
  const { data: session, status } = useSession();
  const [saved, setSaved] = useState(false);
  const [existing, setExisting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [serverError, setServerError] = useState("");
  const [profileLoaded, setProfileLoaded] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    control,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      city: LISTING_CITY,
      areaId: "",
      address: "",
      hoursPerWeek: undefined,
      mode: undefined,
      notes: "",
    },
  });

  useEffect(() => {
    if (status === "loading") return;

    let cancelled = false;

    async function load() {
      const fromSession = {
        name: session?.user?.name?.trim() || "",
        email: session?.user?.email?.trim() || "",
      };

      try {
        if (status === "authenticated") {
          const volRes = await fetch("/api/volunteer", { cache: "no-store" });
          if (volRes.ok) {
            const volJson = await volRes.json();
            const interest = volJson.interest;
            if (interest && !cancelled) {
              reset({
                name: interest.name || fromSession.name,
                email: interest.email || fromSession.email,
                phone: nationalFromStored(interest.phone || ""),
                city: interest.city || LISTING_CITY,
                areaId: interest.areaId || "",
                address: interest.address || "",
                hoursPerWeek: interest.hoursPerWeek,
                mode: interest.mode,
                notes: interest.notes || "",
              });
              setExisting(true);
              setEditing(false);
              setProfileLoaded(true);
              return;
            }
          }

          const res = await fetch("/api/me", { cache: "no-store" });
          if (res.ok) {
            const me = await res.json();
            if (cancelled) return;
            reset({
              ...getValues(),
              name: me.name || fromSession.name,
              email: me.email || fromSession.email,
              phone: nationalFromStored(me.phone || ""),
              city: LISTING_CITY,
              areaId: me.primaryAreaId || me.primaryArea?.id || "",
              address: me.address || "",
              hoursPerWeek: getValues("hoursPerWeek"),
              mode: getValues("mode"),
              notes: getValues("notes") || "",
            });
          } else if (!cancelled) {
            reset({
              ...getValues(),
              name: fromSession.name,
              email: fromSession.email,
              city: LISTING_CITY,
            });
          }
        }
      } catch {
        if (!cancelled && status === "authenticated") {
          reset({
            ...getValues(),
            name: fromSession.name,
            email: fromSession.email,
            city: LISTING_CITY,
          });
        }
      } finally {
        if (!cancelled) setProfileLoaded(true);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session?.user?.email, session?.user?.name, reset]);

  async function onSubmit(data: FormData) {
    setServerError("");
    try {
      const res = await fetch("/api/volunteer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? "Could not submit form");
        return;
      }
      reset(data);
      setExisting(true);
      setEditing(false);
      setSaved(true);
    } catch {
      setServerError("Could not submit form");
    }
  }

  const showForm = !existing || editing;

  return (
    <SiteShell narrow>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
        Volunteer
      </p>
      <h1 className="mt-3 font-display text-display-lg font-semibold text-wall">
        Become a volunteer
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink-muted">
        Help grow verified assistance in Karachi. Your account details are filled
        in when you are logged in - just confirm your area and how you can help.
      </p>

      <div className="mt-6 rounded-2xl border border-border bg-surface px-5 py-4">
        <h2 className="font-display text-lg font-semibold text-ink">
          How we use volunteers
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-ink-muted">
          <li className="flex gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
            <span>
              <strong className="text-ink">On-ground checks</strong> - visit
              schools or families in your town to confirm fee vouchers and
              meetup handovers.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
            <span>
              <strong className="text-ink">Document support</strong> - help
              requesters upload clear fee vouchers, result cards, and contact
              details.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
            <span>
              <strong className="text-ink">Local outreach</strong> - share
              verified book listings and approved fee cases in your area.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
            <span>
              <strong className="text-ink">Digital help</strong> - reply to
              questions, guide donors, and keep community chats useful.
            </span>
          </li>
        </ul>
      </div>

      {existing && !editing ? (
        <div className="panel mt-8">
          <h2 className="font-display text-xl font-semibold text-wall">
            You are registered as a volunteer
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            {saved
              ? "Your details were saved. We will reach out when there is a fit."
              : "Here are the details we have on file. You can update them anytime."}
          </p>
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-soft">Name</dt>
              <dd className="font-medium text-ink">{getValues("name")}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">Email</dt>
              <dd className="font-medium text-ink">{getValues("email")}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">Phone</dt>
              <dd className="font-medium text-ink">
                +92 {getValues("phone")}
              </dd>
            </div>
            <div>
              <dt className="text-ink-soft">City</dt>
              <dd className="font-medium text-ink">{getValues("city")}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">Hours / week</dt>
              <dd className="font-medium text-ink">
                {getValues("hoursPerWeek")}
              </dd>
            </div>
            <div>
              <dt className="text-ink-soft">Mode</dt>
              <dd className="font-medium text-ink">
                {getValues("mode") === "on_ground"
                  ? "On ground"
                  : getValues("mode") === "digital"
                    ? "Digital"
                    : "Both"}
              </dd>
            </div>
            {getValues("notes") ? (
              <div className="sm:col-span-2">
                <dt className="text-ink-soft">Notes</dt>
                <dd className="font-medium text-ink">{getValues("notes")}</dd>
              </div>
            ) : null}
          </dl>
          <button
            type="button"
            className="btn-secondary mt-6"
            onClick={() => {
              setSaved(false);
              setEditing(true);
            }}
          >
            Edit details
          </button>
        </div>
      ) : null}

      {showForm ? (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="panel mt-8 flex flex-col gap-4"
        >
          {existing && editing ? (
            <p className="rounded-xl border border-border bg-sand/60 px-3 py-2 text-sm text-ink-muted">
              Update your volunteer details below.
            </p>
          ) : null}
          {!profileLoaded && status === "authenticated" && (
            <p className="text-sm text-ink-muted">Loading your details…</p>
          )}

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Full name</span>
            <input
              {...register("name")}
              className="input"
              placeholder="Your name"
              autoComplete="name"
            />
            {errors.name && (
              <span className="error-text">{errors.name.message}</span>
            )}
          </label>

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
                type="tel"
                className="input"
                placeholder="3XXXXXXXXX"
                inputMode="numeric"
                autoComplete="tel-national"
              />
            </div>
            {errors.phone && (
              <span className="error-text">{errors.phone.message}</span>
            )}
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="label-text">City</span>
              <input
                {...register("city")}
                className="input"
                placeholder="Karachi"
                autoComplete="address-level2"
              />
              {errors.city && (
                <span className="error-text">{errors.city.message}</span>
              )}
            </label>

            <Controller
              name="areaId"
              control={control}
              render={({ field }) => (
                <AreaSelect
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.areaId?.message}
                />
              )}
            />
          </div>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Address (optional)</span>
            <input
              {...register("address")}
              className="input"
              placeholder="Street / landmark if you have it on your profile"
              autoComplete="street-address"
            />
            {errors.address && (
              <span className="error-text">{errors.address.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">
              How much time can you give in a week?
            </span>
            <select {...register("hoursPerWeek")} className="input">
              <option value="">Select hours</option>
              <option value="1-3">1-3 hours</option>
              <option value="4-6">4-6 hours</option>
              <option value="7-10">7-10 hours</option>
              <option value="10+">10+ hours</option>
            </select>
            {errors.hoursPerWeek && (
              <span className="error-text">{errors.hoursPerWeek.message}</span>
            )}
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="label-text text-sm">How can you help?</legend>
            <label className="choice">
              <input type="radio" value="on_ground" {...register("mode")} />
              <span className="text-base">On ground</span>
            </label>
            <label className="choice">
              <input type="radio" value="digital" {...register("mode")} />
              <span className="text-base">Digital</span>
            </label>
            <label className="choice">
              <input type="radio" value="both" {...register("mode")} />
              <span className="text-base">Both</span>
            </label>
            {errors.mode && (
              <span className="error-text">{errors.mode.message}</span>
            )}
          </fieldset>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Anything else? (optional)</span>
            <textarea
              {...register("notes")}
              rows={3}
              className="input min-h-[88px] resize-y"
              placeholder="Skills, preferred days, or how you want to help"
            />
            {errors.notes && (
              <span className="error-text">{errors.notes.message}</span>
            )}
          </label>

          {serverError && (
            <p className="error-text" role="alert">
              {serverError}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary mt-1"
            >
              {isSubmitting
                ? "Saving…"
                : existing
                  ? "Save changes"
                  : "Submit interest"}
            </button>
            {existing && editing ? (
              <button
                type="button"
                className="btn-secondary mt-1"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      ) : null}
    </SiteShell>
  );
}
