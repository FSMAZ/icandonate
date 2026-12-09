"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";
import { BrandLogo } from "@/components/BrandLogo";
import { CountrySelect } from "@/components/CountrySelect";
import { ProfileAvatarLink } from "@/components/ProfileAvatarLink";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { SocialIconLinks } from "@/components/landing/SocialIconLinks";

const guestLinks = [
  { href: "#listings", label: "Listings" },
  { href: "#faq", label: "FAQ" },
  { href: "/future-plans", label: "Future Plans" },
  { href: "/volunteer", label: "Volunteer" },
  { href: "/careers", label: "Careers" },
  { href: "/feedback", label: "Feedback" },
];

const loggedInLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/assist/fee", label: "Fees Assist" },
  { href: "/listings", label: "Book Listing" },
  { href: "/messages", label: "Messages" },
  { href: "/volunteer", label: "Volunteer" },
  { href: "/careers", label: "Careers" },
  { href: "/request-school", label: "Request to add" },
  { href: "/feedback", label: "Feedback" },
  { href: "/future-plans", label: "Future Plans" },
];

/** Side drawer open/close duration (ms) - keep in sync with CSS */
const MENU_MS = 400;

export function LandingHeader() {
  const { data: session, status } = useSession();
  const loggedIn = status === "authenticated" && Boolean(session?.user);
  const links = loggedIn ? loggedInLinks : guestLinks;

  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const closingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setPortalReady(true);
  }, []);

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
        scrolled
          ? "border-b border-border bg-surface shadow-[0_1px_0_0_rgba(101,67,33,0.12)]"
          : "bg-transparent"
      }`}
    >
      <div className="relative mx-auto flex h-[4.75rem] w-full max-w-6xl items-center gap-3 overflow-visible px-4 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 shrink-0 items-center gap-3 sm:gap-4">
          <CountrySelect compact menuAlign="left" />
          <a
            href="#top"
            className="inline-flex min-w-0 items-center"
            aria-label="icandonate home"
          >
            <BrandLogo size="sm" priority />
          </a>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="hidden items-center md:flex">
            <SocialIconLinks size="compact" className="flex-nowrap" />
          </div>

          <ThemeToggle compact />

          {loggedIn ? (
            <div className="hidden lg:block">
              <ProfileAvatarLink
                name={session?.user?.name}
                email={session?.user?.email}
                image={session?.user?.image}
              />
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-[0.8125rem] font-semibold text-ink transition hover:border-brown hover:shadow-md lg:inline-flex"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="hidden h-10 items-center rounded-xl bg-moss px-3 text-[0.8125rem] font-semibold text-sand transition hover:bg-wall lg:inline-flex"
              >
                Join
              </Link>
            </>
          )}

          <button
            ref={menuBtnRef}
            type="button"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-wall transition duration-300 hover:border-brown"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <div className="flex w-4 flex-col gap-1">
              <span className="h-0.5 w-full bg-wall" />
              <span className="h-0.5 w-full bg-wall" />
              <span className="h-0.5 w-full bg-wall" />
            </div>
          </button>
        </div>
      </div>

      {portalReady &&
        mounted &&
        createPortal(
          <>
            <button
              type="button"
              aria-label="Close menu"
              className={`hamburger-backdrop fixed inset-0 z-[80] cursor-default border-0 bg-ink/45 p-0 ${
                shown ? "is-open" : ""
              }`}
              onClick={() => setOpen(false)}
            />

            <div
              ref={panelRef}
              className={`hamburger-panel fixed inset-y-0 right-0 z-[90] flex w-[min(22rem,100vw)] flex-col overflow-y-auto overscroll-contain border-l border-border sm:w-[24rem] ${
                shown ? "is-open" : ""
              }`}
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
            >
              <div className="flex min-h-full flex-col px-5 pb-8 pt-5 sm:px-6 sm:pt-6">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
                    Menu
                  </p>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-wall transition hover:border-brown hover:bg-sand"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      aria-hidden
                    >
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </div>

                <nav className="mt-5 flex flex-col gap-1">
                  {links.map((link, i) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="hamburger-link group flex min-h-12 items-center gap-3 rounded-2xl border border-transparent px-4 py-2.5 transition hover:border-border hover:bg-sand/80"
                      onClick={() => setOpen(false)}
                      style={{
                        transitionDelay: shown ? `${80 + i * 45}ms` : "0ms",
                      }}
                    >
                      <span className="w-7 shrink-0 font-display text-sm font-semibold text-brown">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 truncate text-lg font-semibold tracking-tight text-ink group-hover:text-wall">
                        {link.label}
                      </span>
                    </a>
                  ))}
                </nav>

                <div
                  className="hamburger-link mt-5 grid grid-cols-2 gap-3 lg:hidden"
                  style={{ transitionDelay: shown ? "200ms" : "0ms" }}
                >
                  {loggedIn ? (
                    <Link
                      href="/dashboard"
                      className="btn-primary col-span-2 inline-flex items-center justify-center gap-2 text-sm"
                      onClick={() => setOpen(false)}
                    >
                      Open dashboard
                    </Link>
                  ) : (
                    <>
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
                    </>
                  )}
                </div>

                <div
                  className="hamburger-link mt-auto rounded-[1.35rem] border border-border bg-gradient-to-br from-sand via-surface to-sand-deep p-5 pt-6"
                  style={{ transitionDelay: shown ? "240ms" : "0ms" }}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brown">
                    Connect
                  </p>
                  <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-wall">
                    Follow icandonate
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    Stay close for local book updates and community tips.
                  </p>
                  <div className="mt-5">
                    <SocialIconLinks onNavigate={() => setOpen(false)} />
                  </div>
                  {loggedIn ? (
                    <Link
                      href="/dashboard"
                      onClick={() => setOpen(false)}
                      className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-wall px-5 text-sm font-semibold text-sand transition hover:bg-brown"
                    >
                      Open dashboard
                    </Link>
                  ) : (
                    <Link
                      href="/signup"
                      onClick={() => setOpen(false)}
                      className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-wall px-5 text-sm font-semibold text-sand transition hover:bg-brown"
                    >
                      Create free account
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </>,
          document.body,
        )}
    </header>
  );
}
