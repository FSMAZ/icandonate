import Link from "next/link";
import dynamic from "next/dynamic";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { ListingsPortal } from "@/components/landing/ListingsPortal";
import { CoreModules } from "@/components/landing/CoreModules";
import { Reveal } from "@/components/landing/Reveal";
import { getCachedPortalListings } from "@/lib/public-listings";

const HeroPlatformVisual = dynamic(
  () =>
    import("@/components/landing/HeroPlatformVisual").then(
      (m) => m.HeroPlatformVisual,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="skeleton mx-auto h-[28rem] w-full max-w-lg rounded-[1.75rem]"
        aria-hidden
      />
    ),
  },
);

const steps = [
  {
    n: "01",
    title: "Create your account",
    body: "Name, email, and Pakistan phone (+92). Verify once, then you are in.",
  },
  {
    n: "02",
    title: "List or browse books",
    body: "Pick your school and class. Public cards never show your home address.",
  },
  {
    n: "03",
    title: "Contact & chat",
    body: "Tap Contact, then Message. You control what contact details others see.",
  },
];

const problems = [
  {
    title: "New books every year feel heavy",
    body: "Families buy fresh sets while last term’s books sit unused. That cost stacks up fast.",
  },
  {
    title: "Public marketplaces feel unsafe",
    body: "Open classifieds mix strangers city-wide. Parents want school-level trust, not random DMs.",
  },
  {
    title: "WhatsApp groups get noisy",
    body: "Posts disappear in chat spam. No clear Buy / Sell filters, no status for sold or donated.",
  },
  {
    title: "Privacy is unclear",
    body: "People hesitate to share a number on a public post. Contact should be intentional, not accidental.",
  },
];

const answers = [
  {
    title: "School-first listings",
    body: "Browse by school and class. Only schools on our local list appear in the dropdown.",
    detail: "APSACS campuses, Fazaia, FG, Foundation, Beaconhouse, and more.",
  },
  {
    title: "Free or set a price",
    body: "Donate freely or list a fair PKR amount. Mark sold or donated when done.",
    detail: "Listings auto-expire after 30 days so the feed stays clean.",
  },
  {
    title: "Contact on your terms",
    body: "Message only, show email, or show phone. You choose in Settings.",
    detail: "Phone and email never sit open on every card by default.",
  },
  {
    title: "In-app chat + alerts",
    body: "Open a private thread after Contact. The notification bell keeps unread messages visible.",
    detail: "Dashboard tracks who viewed and who reached out.",
  },
];

const trustPoints = [
  {
    label: "No home address on feed",
    text: "School and meetup style only: school gate, pickup, or deliver.",
  },
  {
    label: "Respect while donating",
    text: "Ask for a school card when handing books. Keep exchanges responsible.",
  },
  {
    label: "Verified email signup",
    text: "Email + link confirmation before login. Google users are verified automatically.",
  },
  {
    label: "Soft delete control",
    text: "Remove a listing or your account without leaving contacts exposed forever.",
  },
];

const SHOW_MID_SECTIONS = false;

export default async function LandingPage() {
  const portalListings = await getCachedPortalListings().catch(() => []);

  return (
    <div id="top" className="min-h-screen text-ink">
      <LandingHeader />

      {/* Hero */}
      <main id="main-content">
      <section className="relative overflow-hidden pt-[5.5rem] sm:pt-28">
        <div className="pointer-events-none absolute inset-0">
          <div className="glow-moss absolute -left-24 top-0 h-80 w-80 rounded-full blur-3xl" />
          <div className="glow-wall absolute right-0 top-10 h-96 w-96 rounded-full blur-3xl" />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:pb-24">
          <div className="fade-up max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-moss">
              Verified Assistance · Sharing is Caring
            </p>
            <h1 className="mt-5 font-display text-display-xl font-semibold text-wall">
              Help that is verified first.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
              Books, education fees, and medical support - one trusted platform.
              Cases are verified before fundraising; book sharing stays school-local.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/signup"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-moss px-7 text-base font-semibold tracking-tight text-sand shadow-[0_14px_28px_-14px_rgba(110,94,44,0.8)] transition duration-soft ease-smooth hover:-translate-y-0.5 hover:bg-wall"
              >
                Get started
              </Link>
              <Link href="/assist" className="btn-secondary px-7">
                Explore assistance
              </Link>
            </div>
          </div>

          <div className="fade-up-delay px-2 sm:px-6 lg:px-0">
            <HeroPlatformVisual />
          </div>
        </div>
      </section>

      <ListingsPortal initialListings={portalListings} />

      <CoreModules />

      {/* Hidden for now: Problem through Trust & privacy. Set SHOW_MID_SECTIONS = true to restore. */}
      {SHOW_MID_SECTIONS && (
        <>
      {/* Problem */}
      <section id="problem" className="scroll-mt-24 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
              The problem
            </p>
            <h2 className="mt-2 max-w-3xl text-display-lg font-semibold text-wall">
              Books pile up. Trust does not.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
              Every new term, parents buy again while usable books stay idle.
              Groups and random ads are loud, messy, and hard to trust. We
              built icandonate to answer that gap with calm, local sharing.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {problems.map((item, i) => (
              <Reveal key={item.title} delay={i * 90}>
                <article className="landing-card group relative h-full overflow-hidden rounded-[1.35rem] border border-border bg-surface p-6 transition duration-300 hover:-translate-y-1.5 hover:border-brown hover:shadow-[0_24px_48px_-28px_rgba(101,67,33,0.55)]">
                  <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-sand-deep/80 transition duration-500 group-hover:scale-125 group-hover:bg-brown/10" />
                  <p className="relative font-display text-sm font-semibold text-brown">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="relative mt-3 font-display text-lg font-semibold tracking-tight text-ink">
                    {item.title}
                  </h3>
                  <p className="relative mt-2 text-sm leading-relaxed text-ink-muted">
                    {item.body}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Answers */}
      <section
        id="answers"
        className="scroll-mt-24 border-y border-border/70 bg-surface/55 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
              How icandonate answers
            </p>
            <h2 className="mt-2 max-w-3xl text-display-lg font-semibold text-wall">
              Built as a quiet market for school families.
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            {answers.map((item, i) => (
              <Reveal key={item.title} delay={i * 80}>
                <article className="landing-answer group flex h-full gap-4 rounded-[1.35rem] border border-border bg-gradient-to-br from-surface via-surface to-sand/50 p-5 transition duration-300 hover:-translate-y-1 hover:border-wall hover:shadow-[0_22px_44px_-26px_rgba(101,67,33,0.55)] sm:p-6">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-wall text-sm font-semibold text-sand transition duration-300 group-hover:scale-105 group-hover:bg-brown">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold tracking-tight text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {item.body}
                    </p>
                    <p className="mt-3 text-xs font-medium leading-relaxed text-brown">
                      {item.detail}
                    </p>
                  </div>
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
              <div
                className="pointer-events-none absolute -right-8 top-0 h-40 w-40 rounded-full blur-3xl"
                style={{
                  background:
                    "color-mix(in srgb, var(--moss) 25%, transparent)",
                }}
              />
              <div className="relative grid gap-6 lg:grid-cols-[1.4fr_auto] lg:items-center">
                <div>
                  <h2 className="text-display-lg font-semibold text-wall">
                    Books moving again:{" "}
                    <span className="text-moss">Free</span> or{" "}
                    <span className="text-moss">Set a price</span>
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
                    Do not let last term’s textbooks gather dust. Post a listing
                    and meet someone from your school area.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/signup"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-wall px-6 font-semibold text-sand transition hover:-translate-y-0.5 hover:bg-brown"
                  >
                    Start listing
                  </Link>
                  <a href="#how" className="btn-secondary px-6">
                    How it works
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how"
        className="scroll-mt-24 border-y border-border/70 bg-surface/55 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
              How it works
            </p>
            <h2 className="mt-2 max-w-2xl text-display-lg font-semibold text-wall">
              Three calm steps. No open-market chaos.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((step, i) => (
              <Reveal key={step.n} delay={i * 100}>
                <article className="group relative h-full overflow-hidden rounded-2xl border border-border bg-surface p-6 transition duration-300 hover:-translate-y-1.5 hover:border-wall hover:shadow-[0_20px_40px_-24px_rgba(101,67,33,0.5)]">
                  <p className="font-display text-4xl font-semibold tracking-tight text-sand-deep transition duration-300 group-hover:text-brown">
                    {step.n}
                  </p>
                  <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {step.body}
                  </p>
                  <div className="mt-5 h-1 w-10 rounded-full bg-sand-deep transition duration-300 group-hover:w-16 group-hover:bg-wall" />
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section id="about" className="scroll-mt-24 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
                Trust & privacy
              </p>
              <h2 className="mt-2 text-display-lg font-semibold text-wall">
                Premium feel. Local trust. Private by default.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-muted">
                Public cards show first name and school only. Contact details
                unlock by your priority setting, then chat continues inside the
                app.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {trustPoints.map((point, i) => (
                  <div
                    key={point.label}
                    className="rounded-2xl border border-border bg-surface/80 p-4 transition duration-300 hover:-translate-y-1 hover:border-brown hover:shadow-md"
                    style={{ transitionDelay: `${i * 40}ms` }}
                  >
                    <p className="text-sm font-semibold text-wall">
                      {point.label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {point.text}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="rounded-[1.75rem] bg-wall p-1 shadow-[0_28px_50px_-28px_rgba(101,67,33,0.75)]">
                <div className="rounded-[1.55rem] bg-gradient-to-br from-[#7a5230] via-wall to-[#3d2814] p-8 text-sand sm:p-10">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sand/60">
                    Inside the app
                  </p>
                  <p className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                    Dashboard ready
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-white/90">
                    Track listing views, message people who contacted you, edit
                    your profile, and manage soft-delete privacy in one warm
                    wood-toned space.
                  </p>
                  <ul className="mt-6 space-y-2 text-sm text-white/85">
                    {[
                      "Views and contacts per listing",
                      "Mark sold or donated",
                      "Email frequency and contact priority",
                    ].map((line) => (
                      <li key={line} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-sand" />
                        {line}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/login"
                    className="mt-8 inline-flex min-h-11 items-center rounded-xl bg-sand px-5 text-sm font-semibold text-wall transition hover:bg-white"
                  >
                    Login to Dashboard
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

        </>
      )}

      {/* FAQ */}
      <section
        id="faq"
        className="scroll-mt-24 border-y border-border/70 bg-surface/55 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
              FAQ
            </p>
            <h2 className="mt-2 text-display-lg font-semibold text-wall">
              Books, Assist, and how both sides work
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Clear answers on listings, fee help, Received vs Given, and
              privacy - so you can decide in minutes.
            </p>
          </Reveal>
          <Reveal delay={80}>
            <LandingFaq />
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section id="cta" className="scroll-mt-24 pb-20 pt-16 sm:pb-24 sm:pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-[1.75rem] bg-wall px-6 py-14 text-center sm:px-12">
              <div
                className="pointer-events-none absolute -left-10 top-0 h-44 w-44 rounded-full blur-3xl"
                style={{
                  background:
                    "color-mix(in srgb, var(--moss) 45%, transparent)",
                }}
              />
              <div
                className="pointer-events-none absolute -right-8 bottom-0 h-48 w-48 rounded-full blur-3xl"
                style={{
                  background:
                    "color-mix(in srgb, var(--brown) 50%, transparent)",
                }}
              />
              <div className="relative">
                <h2 className="text-display-xl font-semibold text-white">
                  Share books. Give verified help.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-sm text-white sm:text-base">
                  One account for Books and Assist - whether you need support or
                  want to give it.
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
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/40 px-8 text-base font-medium text-white transition hover:border-white hover:bg-white/10"
                  >
                    Login
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
      </main>

      <LandingFooter />
    </div>
  );
}
