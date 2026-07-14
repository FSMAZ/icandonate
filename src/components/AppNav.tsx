"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { NotificationBell } from "@/components/NotificationBell";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/messages", label: "Messages" },
  { href: "/books/feed", label: "Books" },
  { href: "/home", label: "Hub" },
  { href: "/settings", label: "Settings" },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/dashboard"
          className="shrink-0 font-display text-lg font-semibold tracking-tight text-wall sm:text-xl"
        >
          icandonate
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== "/home" &&
                link.href !== "/dashboard" &&
                pathname.startsWith(link.href)) ||
              (link.href === "/dashboard" && pathname === "/dashboard");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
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

        <div className="flex items-center gap-2">
          <NotificationBell />
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-semibold text-ink transition hover:border-brown hover:bg-sand"
          >
            Logout
          </button>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-2 pb-3 md:hidden">
        {links.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== "/home" &&
              link.href !== "/dashboard" &&
              pathname.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`shrink-0 rounded-xl px-3 py-2 text-sm font-medium ${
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
