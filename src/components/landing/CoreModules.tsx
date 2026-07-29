import Link from "next/link";
import { Reveal } from "@/components/landing/Reveal";

const modules = [
  {
    id: "books",
    eyebrow: "Core module 01",
    title: "Books",
    lead: "School-local marketplace",
    body: "Buy, sell, or donate used books near your campus. Contact stays intentional; chat stays in-app.",
    points: [
      "Browse by school and class",
      "Free donate or set a fair price",
      "Mark sold / donated when done",
    ],
    primaryHref: "/signup",
    primaryLabel: "Start with books",
    secondaryHref: "/listings",
    secondaryLabel: "See listings",
    tone: "sand" as const,
  },
  {
    id: "assist",
    eyebrow: "Core module 02",
    title: "Assist",
    lead: "Verified help - two sides",
    body: "Fee assistance is open now. Medical is coming. Every Assist journey is either what you received or what you gave.",
    points: [],
    primaryHref: "/assist",
    primaryLabel: "Open Assist hub",
    secondaryHref: "/assist/fee/new",
    secondaryLabel: "Start a request",
    tone: "wall" as const,
    sides: [
      {
        label: "Received",
        title: "I need verified help",
        text: "Submit a fee case for review. After verification, the community can support - funds go to the school.",
        href: "/assist/fee/new",
        cta: "Request help",
      },
      {
        label: "Given",
        title: "I want to support",
        text: "Browse verified cases and donate with clarity. Track what you gave from your dashboard.",
        href: "/assist/fee",
        cta: "Support a case",
      },
    ],
  },
];

export function CoreModules() {
  return (
    <section id="modules" className="scroll-mt-24 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
            Core modules
          </p>
          <h2 className="mt-2 max-w-3xl font-display text-display-lg font-semibold text-wall">
            Two pillars. One trusted account.
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
            icandonate is built around Books and Assist. Inside Assist, every
            person is either receiving verified help or giving it - both stay
            visible on your dashboard.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {modules.map((mod, i) => (
            <Reveal key={mod.id} delay={i * 90}>
              <article
                className={`flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-border shadow-[0_24px_48px_-32px_var(--shadow-color)] ${
                  mod.tone === "wall"
                    ? "bg-wall text-sand dark:text-[#1f1813]"
                    : "bg-gradient-to-br from-surface via-surface to-sand-deep/50 text-ink"
                }`}
              >
                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <p
                    className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
                      mod.tone === "wall"
                        ? "text-sand/65 dark:text-[#1f1813]/65"
                        : "text-moss"
                    }`}
                  >
                    {mod.eyebrow}
                  </p>
                  <h3 className="mt-2 font-display text-3xl font-semibold tracking-tight">
                    {mod.title}
                  </h3>
                  <p
                    className={`mt-1 text-sm font-semibold ${
                      mod.tone === "wall"
                        ? "text-sand/80 dark:text-[#1f1813]/80"
                        : "text-brown"
                    }`}
                  >
                    {mod.lead}
                  </p>
                  <p
                    className={`mt-3 text-sm leading-relaxed ${
                      mod.tone === "wall"
                        ? "text-sand/80 dark:text-[#1f1813]/80"
                        : "text-ink-muted"
                    }`}
                  >
                    {mod.body}
                  </p>

                  {mod.points.length > 0 && (
                    <ul className="mt-5 space-y-2">
                      {mod.points.map((line) => (
                        <li
                          key={line}
                          className="flex items-start gap-2 text-sm text-ink-muted"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
                          {line}
                        </li>
                      ))}
                    </ul>
                  )}

                  {mod.sides && (
                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      {mod.sides.map((side) => (
                        <div
                          key={side.label}
                          className="rounded-2xl border border-sand/20 bg-sand/10 p-4 dark:border-[#1f1813]/20 dark:bg-[#1f1813]/10"
                        >
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sand/70 dark:text-[#1f1813]/70">
                            {side.label}
                          </p>
                          <p className="mt-1.5 font-display text-base font-semibold text-sand dark:text-[#1f1813]">
                            {side.title}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-sand/75 dark:text-[#1f1813]/75">
                            {side.text}
                          </p>
                          <Link
                            href={side.href}
                            className="mt-3 inline-flex text-xs font-semibold text-sand underline decoration-sand/40 underline-offset-2 hover:decoration-sand dark:text-[#1f1813] dark:decoration-[#1f1813]/40"
                          >
                            {side.cta} →
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto flex flex-wrap gap-2 pt-6">
                    <Link
                      href={mod.primaryHref}
                      className={`inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-semibold transition hover:-translate-y-0.5 ${
                        mod.tone === "wall"
                          ? "bg-sand text-wall hover:bg-white dark:bg-[#1f1813] dark:text-[#f3ebe0]"
                          : "bg-wall text-sand hover:bg-brown dark:text-[#1f1813]"
                      }`}
                    >
                      {mod.primaryLabel}
                    </Link>
                    <Link
                      href={mod.secondaryHref}
                      className={`inline-flex min-h-11 items-center rounded-xl border px-5 text-sm font-semibold transition ${
                        mod.tone === "wall"
                          ? "border-sand/35 text-sand hover:bg-sand/10 dark:border-[#1f1813]/35 dark:text-[#1f1813]"
                          : "border-border text-wall hover:border-wall hover:bg-sand-deep"
                      }`}
                    >
                      {mod.secondaryLabel}
                    </Link>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
