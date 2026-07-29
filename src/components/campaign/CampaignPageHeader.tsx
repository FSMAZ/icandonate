"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { AppNav } from "@/components/AppNav";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const guestLinks = [
  { href: "/assist/fee", label: "Fees Assist" },
  { href: "/listings", label: "Book Listing" },
  { href: "/volunteer", label: "Volunteer" },
  { href: "/verification", label: "How it works" },
];

/**
 * Logged-in: full AppNav menu.
 * Guest: logo + Fees Assist / Book Listing / Volunteer / How it works + Login.
 */
export function CampaignPageHeader({
  browseHref,
  showDonate,
}: {
  browseHref: string;
  showDonate?: boolean;
}) {
  const { data: session, status } = useSession();
  const loggedIn = status === "authenticated" && Boolean(session?.user);

  if (status === "loading") {
    return (
      <header className="sticky top-0 z-40 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <BrandLogo size="sm" />
          <ThemeToggle compact />
        </div>
      </header>
    );
  }

  if (loggedIn) {
    return <AppNav />;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface shadow-[0_1px_0_0_rgba(101,67,33,0.1)]">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/" aria-label="icandonate home" className="shrink-0">
          <BrandLogo size="sm" />
        </Link>
        <nav className="ml-1 hidden min-w-0 flex-1 items-center justify-center gap-0.5 md:flex">
          {guestLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-xl px-3 py-2 text-[0.8125rem] font-medium text-ink-muted transition hover:bg-sand hover:text-wall"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle compact />
          {showDonate ? (
            <a
              href="#donate"
              className="btn-primary hidden !min-h-9 px-4 text-sm sm:inline-flex"
            >
              Donate
            </a>
          ) : null}
          <Link
            href={browseHref}
            className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-wall hover:bg-sand sm:inline-flex"
          >
            Browse
          </Link>
          <Link href="/login" className="btn-secondary !min-h-9 px-3 text-sm">
            Log in
          </Link>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5 md:hidden">
        {guestLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="shrink-0 whitespace-nowrap rounded-xl bg-sand px-3 py-2 text-[0.8125rem] font-medium text-ink-muted"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
