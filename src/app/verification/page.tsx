import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "How icandonate works - donate to verified causes, request fee help, and follow our verification process before any fundraising.",
  alternates: { canonical: "/verification" },
};

const DONOR_STEPS = [
  {
    n: "01",
    title: "Find a cause",
    body: "Browse verified fee assistance cases and local book listings near your town.",
  },
  {
    n: "02",
    title: "Give with clarity",
    body: "See the story, amount needed, and that funds go to the school - never cash to a student.",
  },
  {
    n: "03",
    title: "Track the outcome",
    body: "Approved cases show progress. When paid, a school receipt closes the request.",
  },
];

const REQUESTER_STEPS = [
  {
    n: "01",
    title: "Submit your request",
    body: "Share student details, fee amounts, and guardian contact in a short form.",
  },
  {
    n: "02",
    title: "Upload proof",
    body: "Add the fee voucher and result card so our team can verify the need.",
  },
  {
    n: "03",
    title: "We verify",
    body: "Identity, school, voucher, and fraud checks happen before anything goes public.",
  },
  {
    n: "04",
    title: "Published for donors",
    body: "Only approved requests open for help. You get updates as support comes in.",
  },
];

const VERIFY_STEPS = [
  {
    n: "01",
    title: "Application received",
    body: "Your request stays private until review is complete.",
  },
  {
    n: "02",
    title: "Documents checked",
    body: "Fee voucher and result card must be clear and match the student details.",
  },
  {
    n: "03",
    title: "School & identity",
    body: "We confirm the institution and guardian CNIC before approval.",
  },
  {
    n: "04",
    title: "Fraud & publish",
    body: "Duplicate and risk checks run, then an admin approves or asks for more info.",
  },
];

export default function VerificationPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-5xl">
        <header className="motion-fade-up text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brown">
            Simple · Verified · Transparent
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-wall sm:text-5xl">
            How icandonate works
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
            Every education fee request is verified before donors see it. Books
            stay a neighbour marketplace. Help reaches institutions - not
            unverified cash handovers.
          </p>
        </header>

        <section className="mt-16" aria-labelledby="donors-heading">
          <p className="inline-flex rounded-full border border-moss/30 bg-moss/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-moss">
            For donors
          </p>
          <h2
            id="donors-heading"
            className="mt-3 font-display text-2xl font-semibold text-ink sm:text-3xl"
          >
            Donate Fees in three steps
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {DONOR_STEPS.map((step) => (
              <div
                key={step.n}
                className="rounded-2xl border border-border bg-surface p-5"
              >
                <p className="font-display text-3xl font-semibold text-wall/40">
                  {step.n}
                </p>
                <h3 className="mt-3 font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
          <Link href="/assist/fee" className="btn-primary mt-6 inline-flex text-sm">
            Browse causes
          </Link>
        </section>

        <section className="mt-20" aria-labelledby="requesters-heading">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brown">
            For requesters
          </p>
          <h2
            id="requesters-heading"
            className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl"
          >
            Start a fees request in four steps
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {REQUESTER_STEPS.map((step) => (
              <div
                key={step.n}
                className="rounded-2xl border border-border bg-surface p-5"
              >
                <p className="font-display text-3xl font-semibold text-brown/70">
                  {step.n}
                </p>
                <h3 className="mt-3 font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
          <Link
            href="/assist/fee/new"
            className="btn-secondary mt-6 inline-flex text-sm"
          >
            Start a fee request →
          </Link>
        </section>

        <section
          className="mt-20 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start"
          aria-labelledby="verify-heading"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brown">
              The difference
            </p>
            <h2
              id="verify-heading"
              className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl"
            >
              Our verification process
            </h2>
            <p className="mt-4 leading-relaxed text-ink-muted">
              Requests stay private until documents, identity, and the school
              check out. Only then do donors see the case - with payouts to the
              institution only.
            </p>
            <Link
              href="/assist"
              className="mt-5 inline-flex text-sm font-semibold text-wall underline-offset-4 hover:underline"
            >
              Open assistance hub →
            </Link>
          </div>
          <ol className="divide-y divide-border rounded-2xl border border-border bg-surface">
            {VERIFY_STEPS.map((step) => (
              <li key={step.n} className="flex gap-4 px-5 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-wall text-xs font-bold text-sand">
                  {step.n}
                </span>
                <div>
                  <h3 className="font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="relative mt-20 overflow-hidden rounded-2xl bg-wall px-6 py-12 text-center sm:px-10">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, transparent, transparent 10px, #000 10px, #000 11px)",
            }}
            aria-hidden
          />
          <div className="relative">
            <p className="mx-auto max-w-xl font-display text-2xl font-semibold text-sand sm:text-3xl">
              Ready to get started? Browse a verified cause, or start your own
              request in minutes.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/assist/fee"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brown px-5 text-sm font-semibold text-sand transition hover:bg-brown/90"
              >
                Browse causes
              </Link>
              <Link
                href="/assist/fee/new"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-sand/50 bg-transparent px-5 text-sm font-semibold text-sand transition hover:bg-sand/10"
              >
                Start a request →
              </Link>
            </div>
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
