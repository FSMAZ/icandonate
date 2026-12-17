"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BOOK_CONDITIONS,
  BOOK_SUBJECTS,
  DONATION_RESPECT_MESSAGE,
  HANDOVER_COORDINATE_MESSAGE,
  MEETUP_METHODS,
  SCHOOL_GRADES,
} from "@/lib/config";
import {
  InstitutionCascade,
  type InstitutionFilterValue,
} from "@/components/InstitutionCascade";

function nationalFromStored(phone: string) {
  const raw = phone.replace(/[\s-]/g, "");
  if (raw.startsWith("+92")) return raw.slice(3);
  if (raw.startsWith("92") && raw.length >= 12) return raw.slice(2);
  if (raw.startsWith("0")) return raw.slice(1);
  return raw;
}

const listingSchema = z
  .object({
    type: z.enum(["buy", "sell"]),
    institutionType: z.enum([
      "SCHOOL",
      "COLLEGE",
      "UNIVERSITY",
      "INSTITUTE",
      "OTHER",
    ]),
    schoolId: z.string().optional(),
    grade: z.string().optional(),
    subjects: z.array(z.string()).min(1, "Select at least one subject"),
    booksDetail: z
      .string()
      .min(8, "Describe the books in more detail (titles, editions, etc.)"),
    condition: z.enum(["like_new", "good", "fair"]).optional(),
    priceType: z.enum(["free", "priced", "either"]).optional(),
    priceAmount: z.string().optional(),
    notes: z.string().max(800).optional(),
    meetupMethod: z.enum(["school", "pickup", "deliver"]),
    phone: z
      .string()
      .regex(/^3\d{9}$/, "Enter 10 digits starting with 3 (without 0)"),
  })
  .superRefine((data, ctx) => {
    if (data.institutionType !== "OTHER" && !data.schoolId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select an institution",
        path: ["schoolId"],
      });
    }
    if (data.institutionType === "SCHOOL") {
      if (!data.grade || !SCHOOL_GRADES.includes(data.grade)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select a class / grade",
          path: ["grade"],
        });
      }
    }
    if (data.type === "sell") {
      if (!data.condition) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select book condition",
          path: ["condition"],
        });
      }
      if (data.priceType !== "free" && data.priceType !== "priced") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select Free or Set a price",
          path: ["priceType"],
        });
      }
      if (data.priceType === "priced") {
        const n = Number(data.priceAmount);
        if (!data.priceAmount?.trim() || !Number.isInteger(n) || n < 1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Enter price in PKR",
            path: ["priceAmount"],
          });
        }
      }
    } else if (
      data.priceType !== "free" &&
      data.priceType !== "priced" &&
      data.priceType !== "either"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select a preferred option",
        path: ["priceType"],
      });
    }
  });

type ListingForm = z.infer<typeof listingSchema>;
type Step = 1 | 2 | 3 | 4 | 5;

export default function BooksPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [serverError, setServerError] = useState("");
  const [step, setStep] = useState<Step>(1);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ListingForm>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      type: "buy",
      institutionType: undefined,
      schoolId: "",
      grade: "",
      subjects: [],
      booksDetail: "",
      notes: "",
      phone: "",
      priceAmount: "",
      meetupMethod: "school",
    },
  });

  const listingType = watch("type");
  const institutionType = watch("institutionType");
  const schoolId = watch("schoolId") ?? "";
  const grade = watch("grade") ?? "";
  const selectedSubjects = watch("subjects") ?? [];
  const priceType = watch("priceType");
  const [placeTown, setPlaceTown] = useState("");
  const [placeAreaId, setPlaceAreaId] = useState("");
  const [placeOwnership, setPlaceOwnership] = useState<
    InstitutionFilterValue["ownership"]
  >("");
  const [placeSchoolName, setPlaceSchoolName] = useState("");

  const placeValue: InstitutionFilterValue = {
    town: placeTown,
    areaId: placeAreaId,
    institutionType: institutionType ?? "",
    ownership: placeOwnership,
    schoolId,
    schoolName: placeSchoolName,
    grade,
  };

  useEffect(() => {
    async function loadProfile() {
      if (!session?.user) return;
      try {
        const res = await fetch("/api/me");
        if (!res.ok) return;
        const data = await res.json();
        if (data.phone) setValue("phone", nationalFromStored(data.phone));
        if (data.primaryArea?.town) setPlaceTown(data.primaryArea.town);
        if (data.primaryAreaId) setPlaceAreaId(data.primaryAreaId);
      } catch {
        // leave blank for user
      }
    }
    loadProfile();
  }, [session, setValue]);

  const steps = useMemo(() => {
    return [
      { n: 1 as Step, label: "Buy / Sell" },
      { n: 2 as Step, label: "Place" },
      { n: 3 as Step, label: "Books" },
      { n: 4 as Step, label: listingType === "sell" ? "Offer" : "Need" },
      { n: 5 as Step, label: "Meetup" },
    ];
  }, [listingType]);

  function toggleSubject(subject: string) {
    const current = getValues("subjects") ?? [];
    if (current.includes(subject)) {
      setValue(
        "subjects",
        current.filter((s) => s !== subject),
        { shouldValidate: true },
      );
    } else {
      setValue("subjects", [...current, subject], { shouldValidate: true });
    }
  }

  async function goNext() {
    setServerError("");
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      const ok = await trigger(["institutionType", "schoolId", "grade"]);
      if (ok) setStep(3);
      return;
    }
    if (step === 3) {
      const ok = await trigger(["subjects", "booksDetail"]);
      if (ok) setStep(4);
      return;
    }
    if (step === 4) {
      const ok = await trigger(
        listingType === "sell"
          ? ["condition", "priceType", "priceAmount", "notes"]
          : ["priceType", "notes"],
      );
      if (ok) setStep(5);
      return;
    }
    if (step === 5) {
      const ok = await trigger(["phone", "meetupMethod"]);
      if (ok) handleSubmit(onSubmit)();
    }
  }

  async function onSubmit(data: ListingForm) {
    setServerError("");
    const detailBlock = [
      `Subjects: ${data.subjects.join(", ")}`,
      data.booksDetail.trim(),
    ].join("\n");

    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: data.type,
        priceType: data.priceType,
        priceAmount:
          data.priceType === "priced" ? Number(data.priceAmount) : null,
        institutionType: data.institutionType,
        schoolId:
          data.institutionType === "OTHER" ? null : data.schoolId || null,
        grade: data.institutionType === "SCHOOL" ? data.grade : "",
        booksDetail: detailBlock,
        condition: data.type === "sell" ? data.condition : null,
        notes: data.notes?.trim() || "",
        meetupMethod: data.meetupMethod,
        phone: data.phone,
      }),
    });

    const json = await res.json();
    if (!res.ok) {
      setServerError(json.error ?? "Could not create listing");
      return;
    }

    router.replace(`/listings/${json.listing.id}`);
    router.refresh();
  }

  if (status === "loading") {
    return <main className="page muted">Loading…</main>;
  }

  return (
    <main className="page">
      <div className="fade-up">
        <Link href="/dashboard" className="link-quiet">
          ← Dashboard
        </Link>
        <div className="mt-4 mb-3 h-1.5 w-14 rounded-full bg-gradient-to-r from-wall via-brown to-moss" />
        <h1 className="page-title">
          Books
        </h1>
        <p className="brand-sub">
          {listingType === "sell"
            ? "Tell people exactly which books you are offering."
            : "Tell people exactly which books you need."}
        </p>
      </div>

      <ol className="mt-5 flex flex-wrap gap-x-2 gap-y-1 text-xs text-ink-soft fade-up-delay">
        {steps.map((s, i) => (
          <li key={s.n} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>→</span>}
            <span className={step === s.n ? "font-semibold text-wall" : ""}>
              {s.n}. {s.label}
            </span>
          </li>
        ))}
      </ol>

      <form
        className="panel mt-6 fade-up-delay-2"
        onSubmit={(e) => e.preventDefault()}
      >
        <input type="hidden" {...register("institutionType")} />
        <input type="hidden" {...register("schoolId")} />
        <input type="hidden" {...register("grade")} />

        {step === 1 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium text-ink">
              What do you want to do?
            </p>
            <label className="choice">
              <input type="radio" value="buy" {...register("type")} />
              <span>
                <span className="block text-base font-medium">I want to buy</span>
                <span className="block text-xs text-ink-muted">
                  Looking for books for a class
                </span>
              </span>
            </label>
            <label className="choice">
              <input type="radio" value="sell" {...register("type")} />
              <span>
                <span className="block text-base font-medium">I want to sell / give</span>
                <span className="block text-xs text-ink-muted">
                  Offering books free or at half price
                </span>
              </span>
            </label>
            <button type="button" onClick={goNext} className="btn-primary mt-4">
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4">
            <p className="text-sm font-medium text-ink">
              City, type and institution
            </p>
            <div className="space-y-3">
              <InstitutionCascade
                mode="form"
                value={placeValue}
                onChange={(next) => {
                  setPlaceTown(next.town);
                  setPlaceAreaId(next.areaId);
                  setPlaceOwnership(next.ownership);
                  if (
                    next.institutionType === "SCHOOL" ||
                    next.institutionType === "COLLEGE" ||
                    next.institutionType === "UNIVERSITY" ||
                    next.institutionType === "INSTITUTE" ||
                    next.institutionType === "OTHER"
                  ) {
                    setValue("institutionType", next.institutionType, {
                      shouldValidate: true,
                    });
                  }
                  setValue("schoolId", next.schoolId, { shouldValidate: true });
                  setPlaceSchoolName(next.schoolName ?? "");
                  setValue("grade", next.grade, { shouldValidate: true });
                }}
                errors={{
                  institutionType: errors.institutionType?.message,
                  schoolId: errors.schoolId?.message,
                  grade: errors.grade?.message,
                }}
              />
            </div>

            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-secondary flex-1"
              >
                Back
              </button>
              <button type="button" onClick={goNext} className="btn-primary flex-1">
                Continue
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm font-medium text-ink">
                {listingType === "sell"
                  ? "Which books are you offering?"
                  : "Which books do you need?"}
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                Select subjects, then add titles / editions in the box below.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {BOOK_SUBJECTS.map((subject) => {
                const active = selectedSubjects.includes(subject);
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => toggleSubject(subject)}
                    className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                      active
                        ? "border-wall bg-wall/10 font-semibold text-wall"
                        : "border-border bg-surface text-ink-muted hover:border-brown"
                    }`}
                  >
                    {subject}
                  </button>
                );
              })}
            </div>
            {errors.subjects && (
              <span className="error-text">{errors.subjects.message}</span>
            )}

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="label-text">
                {listingType === "sell"
                  ? "Book titles / set details"
                  : "Exactly what you need"}
              </span>
              <textarea
                {...register("booksDetail")}
                rows={4}
                className="input min-h-[100px] resize-y"
                placeholder={
                  listingType === "sell"
                    ? "Anything you mention - write it like this: English Cambridge coursebook + workbook 2024, Maths PTB textbook, Urdu reader"
                    : "Anything you need - write it like this: Need Class 7 Science complete set, preferably latest edition"
                }
              />
              <span className="text-xs text-ink-muted">
                Write the titles clearly so the other person knows exactly
                which books you have or need.
              </span>
              {errors.booksDetail && (
                <span className="error-text">{errors.booksDetail.message}</span>
              )}
            </label>

            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-secondary flex-1"
              >
                Back
              </button>
              <button type="button" onClick={goNext} className="btn-primary flex-1">
                Continue
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="flex flex-col gap-4">
            {listingType === "sell" ? (
              <>
                <p className="text-sm font-medium text-ink">Condition</p>
                {BOOK_CONDITIONS.map((c) => (
                  <label key={c.value} className="choice">
                    <input
                      type="radio"
                      value={c.value}
                      {...register("condition")}
                    />
                    <span className="text-base">{c.label}</span>
                  </label>
                ))}
                {errors.condition && (
                  <span className="error-text">{errors.condition.message}</span>
                )}

                <p className="mt-2 text-sm font-medium text-ink">Price</p>
                <label className="choice">
                  <input type="radio" value="free" {...register("priceType")} />
                  <span className="text-base">Free</span>
                </label>
                <label className="choice">
                  <input
                    type="radio"
                    value="priced"
                    {...register("priceType")}
                  />
                  <span className="text-base">Set a price</span>
                </label>
                {errors.priceType && (
                  <span className="error-text">{errors.priceType.message}</span>
                )}
                {priceType === "priced" && (
                  <label className="mt-1 flex flex-col gap-1.5 text-sm">
                    <span className="label-text">Price (PKR)</span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      className="input"
                      placeholder="e.g. 1500"
                      {...register("priceAmount")}
                    />
                    {errors.priceAmount && (
                      <span className="error-text">
                        {errors.priceAmount.message}
                      </span>
                    )}
                  </label>
                )}
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-ink">
                  Preferred offer
                </p>
                <label className="choice">
                  <input type="radio" value="free" {...register("priceType")} />
                  <span className="text-base">Prefer free</span>
                </label>
                <label className="choice">
                  <input
                    type="radio"
                    value="priced"
                    {...register("priceType")}
                  />
                  <span className="text-base">Okay with a price</span>
                </label>
                <label className="choice">
                  <input
                    type="radio"
                    value="either"
                    {...register("priceType")}
                  />
                  <span className="text-base">Either is fine</span>
                </label>
                {errors.priceType && (
                  <span className="error-text">{errors.priceType.message}</span>
                )}
              </>
            )}

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="label-text">Extra notes (optional)</span>
              <textarea
                {...register("notes")}
                rows={3}
                className="input min-h-[80px] resize-y"
                placeholder={
                  listingType === "sell"
                    ? "Example: Ready after Friday prayers. A few pages have pen marks."
                    : "Example: Need before new term starts, can collect anytime"
                }
              />
              {errors.notes && (
                <span className="error-text">{errors.notes.message}</span>
              )}
            </label>

            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="btn-secondary flex-1"
              >
                Back
              </button>
              <button type="button" onClick={goNext} className="btn-primary flex-1">
                Continue
              </button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="flex flex-col gap-4">
            <p className="text-sm font-medium text-ink">Meetup details</p>
            <p className="rounded-xl border border-moss/30 bg-sand-deep/70 px-3 py-2.5 text-sm leading-relaxed text-ink">
              {DONATION_RESPECT_MESSAGE}
            </p>
            <p className="text-xs text-ink-soft">
              Contact details shown when someone taps Contact depend on your
              Settings → Contact priority. Listings auto-expire after 30 days.
            </p>

            {session?.user?.email && (
              <div className="rounded-xl border border-border bg-sand-deep/50 px-3 py-2 text-sm">
                <span className="text-ink-soft">Email (from account): </span>
                <span className="font-medium text-ink">
                  {session.user.email}
                </span>
              </div>
            )}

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
                  type="tel"
                  className="input"
                  placeholder="3XXXXXXXXX"
                  inputMode="numeric"
                />
              </div>
              {errors.phone && (
                <span className="error-text">{errors.phone.message}</span>
              )}
            </label>

            <div>
              <p className="text-sm font-medium text-ink">How to hand over?</p>
              <p className="mt-1 text-xs text-ink-soft">
                No home address needed. Pick a safe handover option.
              </p>
              <p className="mt-2 text-sm font-medium leading-relaxed text-danger">
                {HANDOVER_COORDINATE_MESSAGE}
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {MEETUP_METHODS.map((method) => {
                  const atInstitution = method.value === "school";
                  const place = placeSchoolName.trim();
                  const label =
                    atInstitution && place
                      ? `Meet at ${place}`
                      : method.label;
                  const hint =
                    atInstitution && place
                      ? `Hand over inside or outside ${place}`
                      : method.hint;
                  return (
                  <label key={method.value} className="choice">
                    <input
                      type="radio"
                      value={method.value}
                      {...register("meetupMethod")}
                    />
                    <span>
                      <span className="block text-base font-medium">
                        {label}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {hint}
                      </span>
                    </span>
                  </label>
                  );
                })}
              </div>
              {errors.meetupMethod && (
                <span className="error-text">
                  {errors.meetupMethod.message}
                </span>
              )}
            </div>

            {serverError && <p className="error-text">{serverError}</p>}

            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="btn-secondary flex-1"
              >
                Back
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={isSubmitting}
                className="btn-primary flex-1"
              >
                {isSubmitting ? "Publishing…" : "Publish listing"}
              </button>
            </div>
          </div>
        )}
      </form>
    </main>
  );
}
