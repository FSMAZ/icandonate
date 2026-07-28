import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { SocialIconLinks } from "@/components/landing/SocialIconLinks";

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
            Local help: used books first, more community tools coming soon.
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
              <Link href="/listings" className="transition hover:text-white">
                Listings
              </Link>
            </li>
            <li>
              <Link href="/verification" className="transition hover:text-white">
                How it works
              </Link>
            </li>
            <li>
              <Link href="/volunteer" className="transition hover:text-white">
                Become a Volunteer
              </Link>
            </li>
            <li>
              <Link href="/future-plans" className="transition hover:text-white">
                Future Plans
              </Link>
            </li>
            <li>
              <Link href="/request-school" className="transition hover:text-white">
                Request a school
              </Link>
            </li>
            <li>
              <Link href="/support-us" className="transition hover:text-white">
                Support us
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
            <li>
              <Link href="/contact" className="transition hover:text-white">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href="/feedback" className="transition hover:text-white">
                Feedback
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p
            className="text-xs font-semibold uppercase tracking-[0.14em]"
            style={{ color: "rgba(243,235,224,0.6)" }}
          >
            Legal
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link href="/privacy" className="transition hover:text-white">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition hover:text-white">
                Terms of Service
              </Link>
            </li>
          </ul>
          <p
            className="mt-6 text-xs font-semibold uppercase tracking-[0.14em]"
            style={{ color: "rgba(243,235,224,0.6)" }}
          >
            Social
          </p>
          <div className="mt-3">
            <SocialIconLinks
              className="[&_a]:border-sand/40 [&_a]:bg-sand [&_a]:text-brown [&_a]:hover:border-white [&_a]:hover:bg-white [&_a]:hover:text-wall"
            />
          </div>
        </div>
      </div>

      <div style={{ borderTop: "1px solid rgba(243,235,224,0.15)" }}>
        <div
          className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6"
          style={{ color: "rgba(243,235,224,0.65)" }}
        >
          <p>Sharing is Caring. Verified. Trusted. Local.</p>
          <p>© {new Date().getFullYear()} icandonate. Built for local trust.</p>
        </div>
      </div>
    </footer>
  );
}
