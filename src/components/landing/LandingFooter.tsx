import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { SOCIAL_LINKS } from "@/lib/config";

export function LandingFooter() {
  return (
    <footer className="border-t border-border bg-wall text-sand">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <BrandLogo size="lg" onDark />
          <p
            className="mt-3 max-w-sm text-sm leading-relaxed"
            style={{ color: "rgba(243,235,224,0.8)" }}
          >
            Neighbourhood help: school books first, more community tools coming
            soon.
          </p>
        </div>

        <div>
          <p
            className="text-xs font-semibold uppercase tracking-[0.14em]"
            style={{ color: "rgba(243,235,224,0.6)" }}
          >
            Explore
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <a href="#listings" className="transition hover:text-white">
                Listings
              </a>
            </li>
            <li>
              <a href="#how" className="transition hover:text-white">
                How it works
              </a>
            </li>
            <li>
              <a href="#about" className="transition hover:text-white">
                About
              </a>
            </li>
            <li>
              <Link href="/request-school" className="transition hover:text-white">
                Request a school
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p
            className="text-xs font-semibold uppercase tracking-[0.14em]"
            style={{ color: "rgba(243,235,224,0.6)" }}
          >
            Account
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link href="/signup" className="transition hover:text-white">
                Sign up
              </Link>
            </li>
            <li>
              <Link href="/login" className="transition hover:text-white">
                Log in
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="transition hover:text-white">
                Dashboard
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p
            className="text-xs font-semibold uppercase tracking-[0.14em]"
            style={{ color: "rgba(243,235,224,0.6)" }}
          >
            Social
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            {SOCIAL_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <p
            className="mt-3 text-xs"
            style={{ color: "rgba(243,235,224,0.5)" }}
          >
            Links placeholders — send final URLs to update.
          </p>
        </div>
      </div>

      <div style={{ borderTop: "1px solid rgba(243,235,224,0.15)" }}>
        <div
          className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6"
          style={{ color: "rgba(243,235,224,0.65)" }}
        >
          <p>Sharing is Caring is Real</p>
          <p>© {new Date().getFullYear()} icandonate. Built for local trust.</p>
        </div>
      </div>
    </footer>
  );
}
