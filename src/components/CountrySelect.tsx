"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  COUNTRIES,
  DEFAULT_COUNTRY_CODE,
  getCountry,
  type Country,
} from "@/lib/countries";

const STORAGE_KEY = "icandonate_country";

function FlagImg({
  code,
  name,
  className = "",
}: {
  code: string;
  name: string;
  className?: string;
}) {
  const src = `https://flagcdn.com/w40/${code.toLowerCase()}.png`;
  const src2x = `https://flagcdn.com/w80/${code.toLowerCase()}.png`;
  return (
    <img
      src={src}
      srcSet={`${src} 1x, ${src2x} 2x`}
      width={22}
      height={16}
      alt={`${name} flag`}
      loading="lazy"
      decoding="async"
      className={`inline-block shrink-0 rounded-[2px] object-cover shadow-sm ring-1 ring-black/10 ${className}`}
    />
  );
}

export function CountrySelect({
  className = "",
  compact = false,
}: {
  className?: string;
  /** Show flag + short code only (for tight header space) */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Country>(() =>
    getCountry(DEFAULT_COUNTRY_CODE)
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setSelected(getCountry(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    if (open) {
      searchRef.current?.focus();
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [query]);

  function pick(country: Country) {
    setSelected(country);
    setOpen(false);
    setQuery("");
    try {
      localStorage.setItem(STORAGE_KEY, country.code);
    } catch {
      // ignore
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country: ${selected.name}`}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:border-brown hover:shadow-md"
      >
        <FlagImg code={selected.code} name={selected.name} />
        {compact ? (
          <span>{selected.code}</span>
        ) : (
          <span className="max-w-[7.5rem] truncate">{selected.name}</span>
        )}
        <span className="text-[10px] text-ink-soft" aria-hidden>
          ▾
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+0.4rem)] z-[60] w-[min(18rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_18px_40px_-20px_rgba(101,67,33,0.55)]">
          <div className="border-b border-border p-2">
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country…"
              className="input !min-h-10 !rounded-lg !py-2 text-sm"
            />
          </div>
          <ul
            role="listbox"
            aria-label="Countries"
            className="max-h-64 overflow-y-auto py-1"
          >
            {filtered.map((country) => {
              const active = country.code === selected.code;
              return (
                <li key={country.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => pick(country)}
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition ${
                      active
                        ? "bg-wall/10 font-semibold text-wall"
                        : "text-ink hover:bg-sand"
                    }`}
                  >
                    <FlagImg code={country.code} name={country.name} />
                    <span className="flex-1 truncate">{country.name}</span>
                    <span className="text-xs text-ink-soft">{country.code}</span>
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 && (
              <li className="px-3 py-4 text-center text-sm text-ink-muted">
                No country found
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
