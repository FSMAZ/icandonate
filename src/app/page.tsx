import Link from "next/link";
import { AnimatedBookshelf } from "@/components/landing/AnimatedBookshelf";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { Reveal } from "@/components/landing/Reveal";

const browse = [
  {
    title: "School Books",
    count: "Live now",
    body: "Buy or sell textbooks by your school area.",
    href: "/signup",
    live: true,
  },
  {
    title: "Blood Donation",
    count: "Soon",
    body: "Match donors in your neighbourhood when urgent.",
    href: "#",
    live: false,
  },
  {
    title: "NGO Help",
    count: "Soon",
    body: "Local drives and ways to contribute nearby.",
    href: "#",
    live: false,
  },
  {
    title: "Safe Chat",
    count: "Live",
    body: "Message after contact. Phone stays private by default.",
    href: "/signup",
    live: true,
  },
];

const steps = [
  {
    n: "01",
    title: "Create your account",
    body: "Name, email, phone. One signup for neighbourhood help.",
  },
  {
    n: "02",
    title: "List or browse books",
    body: "Pick your school area. Address never shows on the public feed.",
  },
  {
    n: "03",
    title: "Contact & chat",
    body: "Open a private thread. Notification bell keeps you in the loop.",
  },
];

export default function LandingPage() {
  return (
    <div id="top" className="min-h-screen text-ink">
      <LandingHeader />

      {/* Hero */}
      <section className="relative overflow-hidden pt-[5.5rem] sm:pt-28">
        <div className="pointer-events-none absolute inset-0">
          <div className="glow-moss absolute -left-24 top-0 h-80 w-80 rounded-full blur-3xl" />
          <div className="glow-wall absolute right-0 top-10 h-96 w-96 rounded-full blur-3xl" />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:pb-24">
          <div className="fade-up max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-moss">
              Neighbourhood books · Live
            </p>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.02] tracking-tight text-wall sm:text-6xl lg:text-[4.25rem]">
              icandonate
            </h1>
            <p className="mt-3 font-display text-2xl font-medium leading-snug text-brown sm:text-3xl">
              Share school books with{" "}
              <span className="text-moss">neighbours</span>, not strangers online.
            </p>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
              A quiet, privacy-first marketplace for local families.
              Free or Half Price textbooks, school by school.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/signup"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-moss px-7 text-base font-semibold text-sand shadow-[0_14px_28px_-14px_rgba(110,94,44,0.8)] transition hover:-translate-y-0.5 hover:bg-wall"
              >
                Get started free
              </Link>
              <Link href="/login" className="btn-secondary px-7">
                Login to dashboard
              </Link>
            </div>
          </div>

          <div className="fade-up-delay px-2 sm:px-6 lg:px-0">
            <AnimatedBookshelf />
          </div>
        </div>
      </section>

      {/* Browse */}
      <section id="browse" className="scroll-mt-24 border-y border-border/70 bg-surface/55 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
                  Browse by need
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-wall sm:text-4xl">
                  What can you do today?
                </h2>
              </div>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {browse.map((item, i) => (
              <Reveal key={item.title} delay={i * 80}>
                <article
                  className={`group h-full rounded-2xl border border-border bg-surface p-5 transition duration-300 hover:-translate-y-1.5 hover:border-moss hover:shadow-[0_22px_44px_-26px_rgba(101,67,33,0.55)] ${
                    !item.live ? "opacity-75" : ""
                  }`}
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-sand text-wall transition group-hover:bg-wall group-hover:text-sand">
                    <span className="font-display text-lg font-semibold">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                    {item.count}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {item.body}
                  </p>
                  {item.live && (
                    <Link
                      href={item.href}
                      className="mt-4 inline-flex text-sm font-semibold text-wall transition group-hover:text-moss"
                    >
                      Open →
                    </Link>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Promo band */}
      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-[1.75rem] border border-border bg-gradient-to-r from-sand via-surface to-sand-deep px-6 py-10 sm:px-10 sm:py-12">
              <div className="pointer-events-none absolute -right-8 top-0 h-40 w-40 rounded-full blur-3xl" style={{ background: "color-mix(in srgb, var(--moss) 25%, transparent)" }} />
              <div className="relative grid gap-6 lg:grid-cols-[1.4fr_auto] lg:items-center">
                <div>
                  <h2 className="font-display text-3xl font-semibold text-wall sm:text-4xl">
                    Books moving again:{" "}
                    <span className="text-moss">Free</span> or{" "}
                    <span className="text-moss">Half Price</span>
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
                    Don’t let last term’s textbooks gather dust. Post a listing
                    and meet a neighbour from your school area.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/signup"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-wall px-6 font-semibold text-sand transition hover:bg-brown"
                  >
                    Start listing
                  </Link>
                  <a
                    href="#how"
                    className="btn-secondary px-6"
                  >
                    How it works
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-24 border-y border-border/70 bg-surface/55 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
              How it works
            </p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-semibold text-wall sm:text-4xl">
              Three calm steps. No open-market chaos.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((step, i) => (
              <Reveal key={step.n} delay={i * 100}>
                <article className="group relative h-full overflow-hidden rounded-2xl border border-border bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-wall hover:shadow-[0_20px_40px_-24px_rgba(101,67,33,0.5)]">
                  <p className="font-display text-5xl font-semibold text-sand-deep transition group-hover:text-wall">
                    {step.n}
                  </p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {step.body}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* About / privacy */}
      <section id="about" className="scroll-mt-24 py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
              Built for families
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-wall sm:text-4xl">
              Premium feel. Local trust. Private by default.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-muted">
              Public cards show first name and school only. Phone, email, and
              meetup address unlock after you start a chat, because minors may
              be involved.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-ink">
              {[
                "School dropdowns for your local area only",
                "Dashboard with views & contacts",
                "Realtime-feeling chat via light polling",
                "Notification bell for unread messages",
              ].map((line) => (
                <li key={line} className="flex items-start gap-3">
                  <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-moss" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-[1.75rem] bg-wall p-1 shadow-[0_28px_50px_-28px_rgba(101,67,33,0.75)]">
              <div className="rounded-[1.55rem] bg-gradient-to-br from-[#7a5230] via-wall to-[#3d2814] p-8 text-sand">
                <p className="font-display text-2xl font-semibold">Dashboard ready</p>
                <p className="mt-3 text-sm leading-relaxed text-sand/80">
                  Track listing views, message people who contacted you, edit
                  your profile, and manage soft-delete privacy, all in one
                  warm wood-toned experience.
                </p>
                <Link
                  href="/login"
                  className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-sand px-5 text-sm font-semibold text-wall transition hover:bg-white"
                >
                  Login → Dashboard
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section id="cta" className="scroll-mt-24 pb-20 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-[1.75rem] bg-wall px-6 py-14 text-center sm:px-12">
              <div
                className="pointer-events-none absolute -left-10 top-0 h-44 w-44 rounded-full blur-3xl"
                style={{ background: "color-mix(in srgb, var(--moss) 45%, transparent)" }}
              />
              <div
                className="pointer-events-none absolute -right-8 bottom-0 h-48 w-48 rounded-full blur-3xl"
                style={{ background: "color-mix(in srgb, var(--brown) 50%, transparent)" }}
              />
              <div className="relative">
                <h2 className="font-display text-3xl font-semibold text-sand sm:text-5xl">
                  Your shelf can help someone next door.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-sm text-sand/80 sm:text-base">
                  Create an account in under a minute. Premium experience,
                  neighbourhood purpose.
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    href="/signup"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-moss px-8 text-base font-semibold text-sand transition hover:-translate-y-0.5 hover:bg-[#5f5125]"
                  >
                    Sign up
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-sand/35 px-8 text-base font-medium text-sand transition hover:border-sand hover:bg-sand/10"
                  >
                    Login
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}
