"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { CountrySelect } from "@/components/CountrySelect";
import { SocialIconLinks } from "@/components/landing/SocialIconLinks";

const links = [
  { href: "#listings", label: "Listings" },
  { href: "#problem", label: "Why us" },
  { href: "#how", label: "How it works" },
  { href: "#faq", label: "FAQ" },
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
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition duration-300 ${
        scrolled || open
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
            className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition ${
              open
                ? "border-wall bg-wall text-sand shadow-md"
                : "border-border bg-surface text-wall hover:border-brown"
            }`}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <div className="flex w-5 flex-col gap-1.5">
              <span
                className={`h-0.5 w-full transition duration-300 ${
                  open
                    ? "translate-y-2 rotate-45 bg-sand"
                    : "bg-wall"
                }`}
              />
              <span
                className={`h-0.5 w-full transition duration-300 ${
                  open ? "opacity-0 bg-sand" : "bg-wall"
                }`}
              />
              <span
                className={`h-0.5 w-full transition duration-300 ${
                  open
                    ? "-translate-y-2 -rotate-45 bg-sand"
                    : "bg-wall"
                }`}
              />
            </div>
          </button>
        </div>
      </div>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu overlay"
            className="hamburger-backdrop fixed inset-0 top-[4.75rem] z-[45] bg-ink/35 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <div className="hamburger-panel relative z-[55] border-t border-border">
            <div className="hamburger-panel-inner mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
              <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-moss">
                    Menu
                  </p>
                  <nav className="mt-4 flex flex-col gap-1.5">
                    {links.map((link, i) => (
                      <a
                        key={link.href}
                        href={link.href}
                        className="hamburger-link group flex items-center gap-4 rounded-2xl border border-transparent px-3 py-3 transition hover:border-border hover:bg-sand/80"
                        onClick={() => setOpen(false)}
                        style={{ animationDelay: `${i * 55}ms` }}
                      >
                        <span className="font-display text-sm font-semibold text-brown transition group-hover:text-wall">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="text-xl font-semibold tracking-tight text-ink transition group-hover:text-wall sm:text-2xl">
                          {link.label}
                        </span>
                      </a>
                    ))}
                  </nav>

                  <div className="mt-6 grid grid-cols-2 gap-3 md:hidden">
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

                  <div className="mt-5 sm:hidden">
                    <CountrySelect />
                  </div>
                </div>

                <div className="rounded-[1.5rem] border border-border bg-gradient-to-br from-sand via-surface to-sand-deep p-5 shadow-[0_28px_50px_-28px_rgba(101,67,33,0.45)] sm:p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                    Connect
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-wall">
                    Follow icandonate
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    Stay close for local school-book updates and community tips.
                  </p>
                  <div className="mt-5">
                    <SocialIconLinks
                      onNavigate={() => setOpen(false)}
                      className="[&_a]:border-brown/35 [&_a]:bg-surface [&_a]:text-brown [&_a]:hover:border-wall [&_a]:hover:bg-sand [&_a]:hover:text-wall"
                    />
                  </div>
                  <Link
                    href="/signup"
                    onClick={() => setOpen(false)}
                    className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-wall px-5 text-sm font-semibold text-sand transition hover:bg-brown"
                  >
                    Create free account
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </header>
  );
}
