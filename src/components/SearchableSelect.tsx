"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

export type SearchableOption = {
  value: string;
  label: string;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: SearchableOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** Empty-value row label, e.g. "Select town" / "All towns" */
  emptyLabel?: string;
  /** Allow clearing to empty string via emptyLabel row */
  allowEmpty?: boolean;
};

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Search…",
  disabled = false,
  className = "input",
  emptyLabel,
  allowEmpty = true,
}: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedLabel = useMemo(() => {
    if (!value) return emptyLabel || placeholder;
    return options.find((o) => o.value === value)?.label || emptyLabel || placeholder;
  }, [value, options, emptyLabel, placeholder]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent | TouchEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      setOpen(false);
      setQuery("");
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(next: string) {
    onChange(next);
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          if (disabled) return;
          setOpen((v) => !v);
          setQuery("");
        }}
        className={`${className} flex w-full items-center justify-between gap-2 text-left ${
          disabled ? "cursor-not-allowed opacity-60" : ""
        } ${!value ? "text-ink-muted" : "text-ink"}`}
      >
        <span className="min-w-0 truncate">{selectedLabel}</span>
        <span className="shrink-0 text-ink-soft" aria-hidden>
          ▾
        </span>
      </button>

      {open && !disabled ? (
        <div
          id={listId}
          role="listbox"
          className="absolute z-40 mt-1 max-h-64 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
        >
          <div className="border-b border-border p-2">
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="input !min-h-10 w-full text-sm"
              aria-label="Search options"
            />
          </div>
          <ul className="max-h-48 overflow-y-auto py-1">
            {allowEmpty && emptyLabel ? (
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={!value}
                  className={`flex w-full px-3 py-2 text-left text-sm transition hover:bg-sand ${
                    !value ? "bg-sand font-semibold text-wall" : "text-ink-muted"
                  }`}
                  onClick={() => pick("")}
                >
                  {emptyLabel}
                </button>
              </li>
            ) : null}
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-ink-muted">No matches</li>
            ) : (
              filtered.map((o) => (
                <li key={o.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={value === o.value}
                    className={`flex w-full px-3 py-2 text-left text-sm transition hover:bg-sand ${
                      value === o.value
                        ? "bg-sand font-semibold text-wall"
                        : "text-ink"
                    }`}
                    onClick={() => pick(o.value)}
                  >
                    {o.label}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
