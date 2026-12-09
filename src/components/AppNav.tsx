"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { BrandLogo } from "@/components/BrandLogo";
import { NotificationBell } from "@/components/NotificationBell";
import { ProfileAvatarLink } from "@/components/ProfileAvatarLink";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { SocialIconLinks } from "@/components/landing/SocialIconLinks";

const primaryLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/assist/fee", label: "Fees Assist" },
  { href: "/listings", label: "Book Listing" },
  { href: "/messages", label: "Messages" },
  { href: "/volunteer", label: "Volunteer" },
  { href: "/future-plans", label: "Plans" },
];

/** Compact mobile top tabs (hamburger holds the rest). */
const mobileTabLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/messages", label: "Messages" },
  { href: "/volunteer", label: "Volunteer" },
];

/** Mobile hamburger menu only (desktop keeps top primary nav). */
const mobileMenuTop = [
  { href: "/settings", label: "Profile" },
  { href: "/dashboard#listings", label: "My listings" },
  { href: "/settings", label: "Settings" },
];

const mobileMenuMain = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/messages", label: "Messages" },
  { href: "/volunteer", label: "Volunteer" },
  { href: "/careers", label: "Careers" },
  { href: "/request-school", label: "Request to add" },
];

/** Desktop hamburger “more” links (top nav already covers main app). */
const moreLinks = [
  { href: "/settings", label: "Profile" },
  { href: "/dashboard#listings", label: "My listings" },
  { href: "/settings", label: "Settings" },
  { href: "/request-school", label: "Request to add" },
  { href: "/careers", label: "Careers" },
];


export function AppNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }

    function onPointerDown(e: MouseEvent | TouchEvent) {
      const target = e.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (btnRef.current?.contains(target)) return;
      setMenuOpen(false);
    }

    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-surface shadow-[0_1px_0_0_rgba(101,67,33,0.12)]">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center"
            aria-label="icandonate dashboard"
          >
            <BrandLogo size="sm" />
          </Link>

          <nav className="ml-1 hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex">
            {primaryLinks.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/dashboard" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`whitespace-nowrap rounded-xl px-3 py-2 text-[0.8125rem] font-medium transition ${
                    active
                      ? "bg-wall text-sand shadow-sm"
                      : "text-ink-muted hover:bg-sand hover:text-wall"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle compact />
            <NotificationBell />
            <ProfileAvatarLink
              name={session?.user?.name}
              email={session?.user?.email}
              image={session?.user?.image}
            />

            <div className="relative">
              <button
                ref={btnRef}
                type="button"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                  menuOpen
                    ? "border-wall bg-wall text-sand"
                    : "border-border bg-surface text-wall hover:border-brown"
                }`}
              >
                <div className="flex w-4 flex-col gap-1">
                  <span
                    className={`h-0.5 w-full transition ${
                      menuOpen
                        ? "translate-y-[6px] rotate-45 bg-sand"
                        : "bg-wall"
                    }`}
                  />
                  <span
                    className={`h-0.5 w-full transition ${
                      menuOpen ? "opacity-0 bg-sand" : "bg-wall"
                    }`}
                  />
                  <span
                    className={`h-0.5 w-full transition ${
                      menuOpen
                        ? "-translate-y-[6px] -rotate-45 bg-sand"
                        : "bg-wall"
                    }`}
                  />
                </div>
              </button>

              {menuOpen && (
                <div
                  ref={menuRef}
                  className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-60 overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_18px_40px_-20px_rgba(101,67,33,0.55)]"
                  role="menu"
                >
                  <div className="flex flex-col p-1.5">
                    {/* Mobile: Profile / My listings / Settings */}
                    <div className="lg:hidden">
                      {mobileMenuTop.map((link) => (
                        <Link
                          key={`top-${link.label}`}
                          href={link.href}
                          role="menuitem"
                          className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-sand hover:text-wall"
                          onClick={() => setMenuOpen(false)}
                        >
                          {link.label}
                        </Link>
                      ))}
                      <div className="my-1 border-t border-border" />
                      {mobileMenuMain.map((link) => (
                        <Link
                          key={`main-${link.href}`}
                          href={link.href}
                          role="menuitem"
                          className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-sand hover:text-wall"
                          onClick={() => setMenuOpen(false)}
                        >
                          {link.label}
                        </Link>
                      ))}
                    </div>

                    {/* Desktop: compact more menu */}
                    <div className="hidden lg:block">
                      {moreLinks.map((link) => (
                        <Link
                          key={`more-${link.label}`}
                          href={link.href}
                          role="menuitem"
                          className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-sand hover:text-wall"
                          onClick={() => setMenuOpen(false)}
                        >
                          {link.label}
                        </Link>
                      ))}
                    </div>

                    <div className="my-1 border-t border-border" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => signOut({ callbackUrl: "/" })}
                      className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink transition hover:bg-sand hover:text-wall"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5 lg:hidden">
          {mobileTabLinks.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== "/dashboard" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-[0.8125rem] font-medium ${
                  active ? "bg-wall text-sand" : "bg-sand text-ink-muted"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Separate utility bar: tagline + social + feedback */}
      <div className="border-t border-border border-b border-b-wall/25 bg-sand shadow-[0_1px_0_0_rgba(101,67,33,0.12)] dark:border-b-sand/20 dark:bg-sand-deep/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <p className="min-w-0 truncate font-display text-[11px] font-medium tracking-wide text-ink dark:text-sand sm:text-xs">
            Sharing is Caring. Verified. Trusted. Local.
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <SocialIconLinks size="compact" className="!gap-1.5 flex-nowrap" />
            <span
              className="hidden h-4 w-px shrink-0 bg-border sm:block"
              aria-hidden
            />
            <Link
              href="/feedback"
              className="inline-flex min-h-8 items-center rounded-lg border border-border bg-white px-3 py-1 text-xs font-semibold text-wall shadow-sm transition hover:border-wall hover:bg-white hover:shadow dark:border-sand/30 dark:bg-white dark:text-wall"
            >
              Feedback
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
