import { FuturePlansMenu } from "@/components/FuturePlansMenu";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";

export const metadata = {
  title: "Future plans · icandonate",
  description:
    "Explore future categories icandonate may grow into beyond used books.",
};

export default function FuturePlansPage() {
  return (
    <div className="min-h-screen text-ink">
      <LandingHeader />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-[6.5rem] sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
          Roadmap
        </p>
        <h1 className="mt-3 font-display text-display-lg font-semibold text-wall">
          Future plans
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
          Books are live today. Below is a static look at categories we may
          build next — open any row with + to explore ideas. Nothing here is
          live yet.
        </p>

        <div className="mt-10">
          <FuturePlansMenu />
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
