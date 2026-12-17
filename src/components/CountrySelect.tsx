"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_COUNTRY_CODE,
  getCountry,
  getSelectableCountries,
  type Country,
} from "@/lib/countries";

const STORAGE_KEY = "icandonate_country";
const SELECTABLE_COUNTRIES = getSelectableCountries();
const ONLY_COUNTRY =
  SELECTABLE_COUNTRIES.length === 1 ? SELECTABLE_COUNTRIES[0] : null;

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
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      srcSet={`${src} 1x, ${src2x} 2x`}
      width={22}
      height={16}
      alt=""
      title={`${name} flag`}
      loading="lazy"
      decoding="async"
      className={`inline-block h-4 w-[22px] shrink-0 rounded-[2px] object-cover shadow-sm ring-1 ring-black/10 ${className}`}
    />
  );
}

export function CountrySelect({
  className = "",
  compact = false,
  /** Dropdown opens to this side of the trigger */
  menuAlign = "left",
}: {
  className?: string;
  compact?: boolean;
  menuAlign?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Country>(
    () => ONLY_COUNTRY ?? getCountry(DEFAULT_COUNTRY_CODE),
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ONLY_COUNTRY) {
      setSelected(ONLY_COUNTRY);
      try {
        localStorage.setItem(STORAGE_KEY, ONLY_COUNTRY.code);
      } catch {
        // ignore
      }
      return;
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const match = SELECTABLE_COUNTRIES.find((country) => country.code === saved);
      if (match) setSelected(match);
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
    if (open) searchRef.current?.focus();
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SELECTABLE_COUNTRIES;
    return SELECTABLE_COUNTRIES.filter(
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

  const locked = Boolean(ONLY_COUNTRY);

  return (
    <div ref={rootRef} className={`relative z-[70] ${className}`}>
      <button
        type="button"
        aria-haspopup={locked ? undefined : "listbox"}
        aria-expanded={locked ? undefined : open}
        aria-label={`Country: ${selected.name}`}
        disabled={locked}
        onClick={() => {
          if (!locked) setOpen((v) => !v);
        }}
        className={`inline-flex items-center justify-center gap-1.5 border border-border bg-surface font-semibold text-ink ${
          locked
            ? "cursor-default"
            : "transition hover:border-brown hover:shadow-md"
        } ${
          compact
            ? "h-10 min-h-10 rounded-xl px-3 text-sm"
            : "min-h-11 rounded-xl px-3 text-sm"
        }`}
      >
        <FlagImg code={selected.code} name={selected.name} />
        {compact ? (
          <span className="leading-none">{selected.code}</span>
        ) : (
          <span className="max-w-[7.5rem] truncate leading-none">
            {selected.name}
          </span>
        )}
        {locked ? null : (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            className={`shrink-0 text-ink-soft transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        )}
      </button>

      {!locked && open && (
        <div
          className={`country-menu absolute top-[calc(100%+0.45rem)] z-[80] w-[min(17.5rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_18px_40px_-18px_rgba(101,67,33,0.55)] ${
            menuAlign === "right" ? "right-0" : "left-0"
          }`}
          style={
            menuAlign === "left"
              ? { left: 0, right: "auto" }
              : { right: 0, left: "auto" }
          }
        >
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
            className="max-h-60 overflow-y-auto overscroll-contain py-1"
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
                    className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition ${
                      active
                        ? "bg-wall/10 font-semibold text-wall"
                        : "text-ink hover:bg-sand"
                    }`}
                  >
                    <FlagImg code={country.code} name={country.name} />
                    <span className="min-w-0 flex-1 truncate">
                      {country.name}
                    </span>
                    <span className="shrink-0 text-xs text-ink-soft">
                      {country.code}
                    </span>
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
