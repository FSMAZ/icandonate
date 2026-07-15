"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { CountrySelect } from "@/components/CountrySelect";
import { SocialIconLinks } from "@/components/landing/SocialIconLinks";

const links = [
  { href: "#listings", label: "Listings" },
  { href: "#faq", label: "FAQ" },
  { href: "/request-school", label: "Request a school" },
];

/** Menu open/close animation duration (ms) */
const MENU_MS = 350;

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const closingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (closingTimer.current) {
      clearTimeout(closingTimer.current);
      closingTimer.current = null;
    }

    if (open) {
      setMounted(true);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setShown(true));
      });
      return () => cancelAnimationFrame(id);
    }

    setShown(false);
    closingTimer.current = setTimeout(() => {
      setMounted(false);
      closingTimer.current = null;
    }, MENU_MS);

    return () => {
      if (closingTimer.current) clearTimeout(closingTimer.current);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    function onPointerDown(e: MouseEvent | TouchEvent) {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (menuBtnRef.current?.contains(target)) return;
      setOpen(false);
    }

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });

    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition duration-300 ${
        scrolled || open || mounted
          ? "border-b border-border bg-surface/95 shadow-[0_10px_30px_-20px_rgba(101,67,33,0.5)] backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="relative z-[60] mx-auto flex h-[4.75rem] w-full max-w-6xl items-center gap-3 overflow-visible px-4 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 shrink-0 items-center gap-3 sm:gap-4">
          <CountrySelect compact menuAlign="left" />
          <a
            href="#top"
            className="inline-flex min-w-0 items-center"
            aria-label="icandonate.com home"
          >
            <BrandLogo size="sm" priority />
          </a>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="hidden items-center md:flex">
            <SocialIconLinks size="compact" className="flex-nowrap" />
          </div>

          <Link
            href="/login"
            className="hidden h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-ink transition hover:border-brown hover:shadow-md lg:inline-flex"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="hidden h-10 items-center rounded-xl bg-moss px-3 text-sm font-semibold text-sand transition hover:bg-wall lg:inline-flex"
          >
            Join
          </Link>

          <button
            ref={menuBtnRef}
            type="button"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition duration-300 ${
              open
                ? "border-wall bg-wall text-sand shadow-md"
                : "border-border bg-surface text-wall hover:border-brown"
            }`}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <div className="flex w-4 flex-col gap-1">
              <span
                className={`h-0.5 w-full transition duration-300 ease-out ${
                  open ? "translate-y-[6px] rotate-45 bg-sand" : "bg-wall"
                }`}
              />
              <span
                className={`h-0.5 w-full transition duration-300 ease-out ${
                  open ? "opacity-0 bg-sand" : "bg-wall"
                }`}
              />
              <span
                className={`h-0.5 w-full transition duration-300 ease-out ${
                  open ? "-translate-y-[6px] -rotate-45 bg-sand" : "bg-wall"
                }`}
              />
            </div>
          </button>
        </div>
      </div>

      {mounted && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className={`hamburger-backdrop fixed inset-0 z-[55] cursor-default border-0 bg-ink/45 p-0 ${
              shown ? "is-open" : ""
            }`}
            onClick={() => setOpen(false)}
          />

          <div
            ref={panelRef}
            className={`hamburger-panel fixed inset-x-0 top-[4.75rem] z-[56] max-h-[min(32rem,calc(100dvh-5.25rem))] overflow-y-auto overscroll-contain border-t border-border sm:max-h-[calc(100dvh-5.5rem)] ${
              shown ? "is-open" : ""
            }`}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
          >
            <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-8">
              <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
                <div className="min-w-0 pl-1 sm:pl-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-moss">
                    Menu
                  </p>
                  <nav className="mt-4 flex flex-col gap-1">
                    {links.map((link, i) => (
                      <a
                        key={link.href}
                        href={link.href}
                        className="hamburger-link group flex min-h-12 items-center gap-3 rounded-2xl border border-transparent px-4 py-2.5 transition hover:border-border hover:bg-sand/80"
                        onClick={() => setOpen(false)}
                        style={{ transitionDelay: shown ? `${i * 40}ms` : "0ms" }}
                      >
                        <span className="w-7 shrink-0 font-display text-sm font-semibold text-brown">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 truncate text-lg font-semibold tracking-tight text-ink group-hover:text-wall sm:text-xl">
                          {link.label}
                        </span>
                      </a>
                    ))}
                  </nav>

                  <div className="mt-5 grid grid-cols-2 gap-3 lg:hidden">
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
                      Join
                    </Link>
                  </div>

                  <div className="mt-5 border-t border-border pt-5 sm:hidden">
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                      Social
                    </p>
                    <SocialIconLinks onNavigate={() => setOpen(false)} />
                  </div>
                </div>

                <div className="min-w-0 rounded-[1.35rem] border border-border bg-gradient-to-br from-sand via-surface to-sand-deep p-5 sm:p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                    Connect
                  </p>
                  <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-wall sm:text-2xl">
                    Follow icandonate
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    Stay close for local school-book updates and community tips.
                  </p>
                  <div className="mt-5">
                    <SocialIconLinks onNavigate={() => setOpen(false)} />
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
