import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/** Only school books is live; other neighbourhood options stay Coming Soon. */
const options = [
  {
    title: "School books",
    description: "Buy or sell textbooks with full details, school by school.",
    href: "/books",
    badge: "Open",
    live: true,
  },
  {
    title: "Blood donation",
    description: "Find donors nearby when you need a match.",
    href: null,
    badge: "Coming soon",
    live: false,
  },
  {
    title: "NGO help",
    description: "Local drives and volunteering near you.",
    href: null,
    badge: "Coming soon",
    live: false,
  },
] as const;

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  const firstName = session?.user?.name?.split(" ")[0] ?? "there";

  return (
    <main className="page">
      <header className="mb-8 fade-up">
        <div className="mb-4 h-1.5 w-16 rounded-full bg-gradient-to-r from-wall via-brown to-moss" />
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-moss">
          Choose what you need
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-wall">
          icandonate
        </h1>
        <p className="mt-3 muted">
          Assalam o Alaikum, {firstName}. Select one option below to continue.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        {options.map((option, index) => {
          const delay =
            index === 0
              ? "fade-up"
              : index === 1
                ? "fade-up-delay"
                : "fade-up-delay-2";

          const inner = (
            <div
              className={`panel transition duration-200 ${delay} ${
                option.live
                  ? "hover:-translate-y-0.5 hover:border-brown active:translate-y-0"
                  : "cursor-not-allowed opacity-55"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  {option.title}
                </h2>
                <span className={option.live ? "badge-live" : "badge-soon"}>
                  {option.badge}
                </span>
              </div>
              <p className="mt-1 muted">{option.description}</p>
              {option.live ? (
                <p className="mt-3 text-sm font-semibold text-wall">
                  Continue →
                </p>
              ) : (
                <p className="mt-3 text-xs text-ink-soft">Not available yet</p>
              )}
            </div>
          );

          if (option.live && option.href) {
            return (
              <Link key={option.title} href={option.href} className="block">
                {inner}
              </Link>
            );
          }

          return (
            <div key={option.title} aria-disabled="true">
              {inner}
            </div>
          );
        })}
      </div>
    </main>
  );
}
