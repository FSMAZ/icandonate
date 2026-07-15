"use client";

import { useState } from "react";

const FAQS = [
  {
    q: "Is icandonate only for school books?",
    a: "Books are live today. Blood donation and NGO tools are planned next. One account will cover each local help category as we open them.",
  },
  {
    q: "Will my full address show on the public feed?",
    a: "No. Listings show school, class, and book details. Home address is never published on the public feed.",
  },
  {
    q: "How does Contact work?",
    a: "When someone taps Contact, you decide what they can see in Settings: message only, email, or phone. Chat stays inside the app either way.",
  },
  {
    q: "Are listings free forever?",
    a: "Posting is free. Each listing stays active for 30 days, then expires automatically so the feed stays fresh. You can mark sold or donated anytime.",
  },
  {
    q: "What if my school is missing?",
    a: "Use Request a school. Share the full name, address, board, and classes. We review and add schools that fit the local network.",
  },
  {
    q: "Do I need Google to sign up?",
    a: "No. You can sign up with email and a Pakistan mobile number (+92), or continue with Google. Email verification unlocks login after signup.",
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
