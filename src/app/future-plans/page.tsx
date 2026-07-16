import Link from "next/link";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";

export const metadata = {
  title: "Future plans · icandonate",
  description:
    "What is coming next on icandonate beyond used books and local sharing.",
};

const plans = [
  {
    n: "01",
    title: "Blood donation network",
    body: "Connect verified local donors and seekers with clear urgency, location, and contact preferences — without public spam.",
  },
  {
    n: "02",
    title: "NGO & community tools",
    body: "Help neighbourhood organisations post needs, collect support, and coordinate responsibly with families nearby.",
  },
  {
    n: "03",
    title: "More categories of local help",
    body: "Expand beyond books into other trusted give-and-get categories, while keeping privacy and verification first.",
  },
  {
    n: "04",
    title: "Stronger local trust layer",
    body: "School and area verification, clearer respect guidelines, and tools that keep exchanges calm and accountable.",
  },
];

export default function FuturePlansPage() {
  return (
    <div className="min-h-screen text-ink">
      <LandingHeader />
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-[6.5rem] sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
          Roadmap
        </p>
        <h1 className="mt-3 font-display text-display-lg font-semibold text-wall">
          Future plans
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
          Books are live today. Next, we are building more ways for verified
          local communities to help each other — carefully, privately, and with
          the same calm product feel.
        </p>

        <ol className="mt-10 space-y-4">
          {plans.map((plan) => (
            <li
              key={plan.n}
              className="rounded-[1.35rem] border border-border bg-surface p-5 sm:p-6"
            >
              <p className="font-display text-sm font-semibold text-brown">
                {plan.n}
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold text-ink">
                {plan.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
                {plan.body}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/support-us" className="btn-primary">
            Support us
          </Link>
          <Link href="/feedback" className="btn-secondary">
            Send feedback
          </Link>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
