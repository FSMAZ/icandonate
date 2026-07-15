"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { CountrySelect } from "@/components/CountrySelect";
import { SocialIconLinks } from "@/components/landing/SocialIconLinks";

const links = [
  { href: "#listings", label: "Listings" },
  { href: "#how", label: "How it works" },
  { href: "#about", label: "About" },
  { href: "#cta", label: "Join" },
];

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition duration-300 ${
        scrolled
          ? "border-b border-border bg-surface/90 shadow-[0_10px_30px_-20px_rgba(101,67,33,0.5)] backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-[4.75rem] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <a
            href="#top"
            className="inline-flex items-center"
            aria-label="icandonate.com home"
          >
            <BrandLogo size="md" priority />
          </a>
        </div>

        <nav className="hidden items-center gap-6 lg:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-ink-muted transition hover:text-wall"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <CountrySelect compact />
          </div>
          <Link
            href="/login"
            className="hidden min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:border-brown hover:shadow-md md:inline-flex"
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full bg-wall text-[11px] text-sand"
              aria-hidden
            >
              ⌂
            </span>
            Login
          </Link>
          <Link
            href="/signup"
            className="hidden min-h-11 items-center rounded-xl bg-moss px-4 text-sm font-semibold text-sand transition hover:-translate-y-0.5 hover:bg-wall hover:shadow-lg md:inline-flex"
          >
            Sign up
          </Link>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <div className="flex w-5 flex-col gap-1.5">
              <span
                className={`h-0.5 w-full bg-wall transition ${
                  open ? "translate-y-2 rotate-45" : ""
                }`}
              />
              <span
                className={`h-0.5 w-full bg-wall transition ${
                  open ? "opacity-0" : ""
                }`}
              />
              <span
                className={`h-0.5 w-full bg-wall transition ${
                  open ? "-translate-y-2 -rotate-45" : ""
                }`}
              />
            </div>
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-surface/95 px-4 py-4 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-col gap-4">
            <div className="flex flex-col gap-1 lg:hidden">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="rounded-lg px-2 py-2 text-base font-medium text-ink hover:bg-sand"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 md:hidden">
              <Link
                href="/login"
                className="btn-secondary text-sm"
                onClick={() => setOpen(false)}
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="btn-primary text-sm"
                onClick={() => setOpen(false)}
              >
                Sign up
              </Link>
            </div>

            <div className="sm:hidden">
              <CountrySelect />
            </div>

            <div className="border-t border-border pt-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">
                Social
              </p>
              <SocialIconLinks onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
