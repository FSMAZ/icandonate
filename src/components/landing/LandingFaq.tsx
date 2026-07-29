"use client";

import { useState } from "react";

const FAQS = [
  {
    q: "What can I do on icandonate?",
    a: "Two core modules: Books (buy, sell, or donate school books locally) and Assist (verified fee help today; medical coming soon). One account covers both.",
  },
  {
    q: "What is the difference between Received and Given in Assist?",
    a: "Received means you opened a verified help request (for example school fees). Given means you donated toward someone’s verified case. Your dashboard tracks both sides clearly.",
  },
  {
    q: "Where does Assist money go?",
    a: "For fee assistance, donations are meant for the school - not cash handed to the student. Cases are verified before fundraising opens.",
  },
  {
    q: "Is icandonate only for books?",
    a: "No. Books are live, fee assistance is open, and medical support is on the roadmap. More local-help categories will share the same trusted account.",
  },
  {
    q: "Will my full address show on the public feed?",
    a: "No. Book listings show area, class, and book details. Home address is never published on the public feed.",
  },
  {
    q: "How does Contact work for books?",
    a: "When someone taps Contact on your listing, you decide what they can see in Settings: message only, email, or phone. Chat stays inside the app.",
  },
  {
    q: "Are listings and Assist requests free?",
    a: "Posting books is free. Listings stay active for 30 days, then expire so the feed stays fresh. Starting a fee-assist request is free; donors give only when they choose a verified case.",
  },
  {
    q: "What if my school is missing?",
    a: "After you log in, use Request to add. Choose school, college, university, or institute, then share the full name, address, and programs or classes. We review and add places that fit the local network.",
  },
  {
    q: "Do I need Google to sign up?",
    a: "No. Sign up with email and a Pakistan mobile number (+92), or continue with Google. Email verification unlocks login after signup.",
  },
];

export function LandingFaq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="mt-10 space-y-3">
      {FAQS.map((item, i) => {
        const isOpen = open === i;
        return (
          <div
            key={item.q}
            className={`landing-faq-item group overflow-hidden rounded-2xl border transition duration-300 ${
              isOpen
                ? "border-brown/50 bg-surface shadow-[0_18px_40px_-28px_rgba(101,67,33,0.55)]"
                : "border-border bg-surface/70 hover:border-brown/40 hover:bg-surface"
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-start gap-4 px-5 py-4 text-left sm:px-6"
            >
              <span className="mt-0.5 font-display text-sm font-semibold text-brown">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex-1 text-base font-semibold tracking-tight text-ink sm:text-lg">
                {item.q}
              </span>
              <span
                className={`mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brown/30 text-brown transition duration-300 ${
                  isOpen ? "rotate-45 bg-wall text-sand border-wall" : "bg-sand"
                }`}
                aria-hidden
              >
                +
              </span>
            </button>
            <div
              className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              }`}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-5 text-sm leading-relaxed text-ink-muted sm:px-6 sm:pl-[3.75rem]">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
