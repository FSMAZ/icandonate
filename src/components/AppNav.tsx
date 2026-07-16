"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { BrandLogo } from "@/components/BrandLogo";
import { NotificationBell } from "@/components/NotificationBell";
import { SocialIconLinks } from "@/components/landing/SocialIconLinks";

const primaryLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/listings", label: "Listings" },
  { href: "/messages", label: "Messages" },
  { href: "/support-us", label: "Support" },
  { href: "/feedback", label: "Feedback" },
  { href: "/future-plans", label: "Future Plans" },
];

const menuLinks = [
  { href: "/dashboard#listings", label: "My listings" },
  { href: "/settings", label: "Settings" },
];

export function AppNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const accountLabel =
    session?.user?.email?.trim() ||
    session?.user?.name?.trim() ||
    "Account";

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
    <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex shrink-0 items-center"
          aria-label="icandonate dashboard"
        >
          <BrandLogo size="sm" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {primaryLinks.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== "/dashboard" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-xl px-3 py-2 text-[0.8125rem] font-medium transition ${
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

        <div className="flex min-w-0 items-center gap-2">
          <div className="hidden items-center sm:flex">
            <SocialIconLinks size="compact" className="flex-nowrap" />
          </div>
          <NotificationBell />

          <Link
            href="/dashboard"
            title={accountLabel}
            className="hidden max-w-[11rem] truncate rounded-xl border border-border bg-surface px-3 py-2 text-[0.8125rem] font-semibold text-wall transition hover:border-brown hover:bg-sand sm:inline-block"
          >
            {accountLabel}
          </Link>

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
                    menuOpen ? "translate-y-[6px] rotate-45 bg-sand" : "bg-wall"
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
                className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_18px_40px_-20px_rgba(101,67,33,0.55)]"
                role="menu"
              >
                <div className="flex flex-col p-1.5">
                  <Link
                    href="/dashboard"
                    role="menuitem"
                    className="rounded-xl px-3 py-2.5 text-sm font-semibold text-wall transition hover:bg-sand"
                    onClick={() => setMenuOpen(false)}
                  >
                    <span className="block truncate">{accountLabel}</span>
                    <span className="mt-0.5 block text-xs font-medium text-ink-muted">
                      Open dashboard
                    </span>
                  </Link>
                  <div className="my-1 border-t border-border" />
                  {menuLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      role="menuitem"
                      className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-sand hover:text-wall"
                      onClick={() => setMenuOpen(false)}
                    >
                      {link.label}
                    </Link>
                  ))}
                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink transition hover:bg-sand hover:text-wall"
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-2 pb-3 md:hidden">
        {primaryLinks.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== "/dashboard" && pathname.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`shrink-0 rounded-xl px-3 py-2 text-[0.8125rem] font-medium ${
                active ? "bg-wall text-sand" : "bg-sand text-ink-muted"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
