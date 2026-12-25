"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  options: string[];
  placeholder?: string;
  invalid?: boolean;
};

/** Text field with a styled suggestion list. Values outside the list are allowed. */
export function SuggestInput({
  id,
  value,
  onChange,
  onBlur,
  options,
  placeholder,
  invalid = false,
}: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [active, setActive] = useState(-1);

  // Show every option on open, and filter only once the person types.
  const shown = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!typing || !q) return options;
    return options.filter((item) => item.toLowerCase().includes(q));
  }, [options, typing, value]);

  useEffect(() => {
    if (active < 0) return;
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function show() {
    setTyping(false);
    setActive(-1);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function pick(next: string) {
    onChange(next);
    close();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        show();
        return;
      }
      if (shown.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) =>
        current < 0
          ? step > 0
            ? 0
            : shown.length - 1
          : (current + step + shown.length) % shown.length,
      );
    } else if (event.key === "Enter" && open && shown[active]) {
      event.preventDefault();
      pick(shown[active]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
    }
  }

  const visible = open && shown.length > 0;

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(event) => {
        if (rootRef.current?.contains(event.relatedTarget as Node | null)) return;
        close();
        onBlur?.();
      }}
    >
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={visible}
        aria-controls={listId}
        aria-activedescendant={
          visible && active >= 0 ? `${listId}-${active}` : undefined
        }
        aria-invalid={invalid}
        className="input !pr-11"
        placeholder={placeholder}
        value={value}
        onFocus={show}
        onClick={() => {
          if (!open) show();
        }}
        onChange={(event) => {
          onChange(event.target.value);
          setTyping(true);
          setActive(-1);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className={`pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-soft transition-transform duration-200 ${
          visible ? "rotate-180" : ""
        }`}
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>

      {visible ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1 max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface py-1 shadow-lg"
        >
          {shown.map((item, index) => (
            <li
              key={item}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={item === value}
              // Keep focus in the field so blur does not close the list first.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(item)}
              className={`cursor-pointer px-3.5 py-2.5 text-left text-sm transition hover:bg-sand ${
                item === value ? "font-semibold text-wall" : "text-ink"
              } ${item === value || index === active ? "bg-sand" : ""}`}
            >
              {item}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
