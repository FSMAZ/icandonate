"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";

const pillars = [
  {
    id: "books",
    label: "Books",
    title: "School-local sharing",
    body: "Buy, sell, or donate used books near your campus.",
    status: "Live",
    tone: "wall" as const,
    delay: "0ms",
  },
  {
    id: "fee",
    label: "Fee assist",
    title: "Verified education fees",
    body: "Support goes to the school - never cash to the student.",
    status: "Open",
    tone: "moss" as const,
    delay: "120ms",
  },
  {
    id: "medical",
    label: "Medical",
    title: "Treatment support",
    body: "Hospital and pharmacy pathways - opening soon.",
    status: "Soon",
    tone: "brown" as const,
    delay: "240ms",
  },
];

function Mark({ tone }: { tone: "wall" | "moss" | "brown" }) {
  const fill =
    tone === "moss"
      ? "var(--moss)"
      : tone === "brown"
        ? "var(--brown)"
        : "var(--wall)";
  return (
    <span
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sand shadow-sm dark:text-[#1f1813]"
      style={{ background: fill }}
      aria-hidden
    >
      {tone === "wall" && (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M5 4.5h5.5a3 3 0 0 1 3 3V20a2.5 2.5 0 0 0-2.5-2.5H5V4.5Z" />
          <path d="M19 4.5h-5.5a3 3 0 0 0-3 3V20a2.5 2.5 0 0 1 2.5-2.5H19V4.5Z" />
        </svg>
      )}
      {tone === "moss" && (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M12 3v18M7 8h10M7 12h10M9 16h6" />
          <rect x="5" y="5" width="14" height="14" rx="2.5" />
        </svg>
      )}
      {tone === "brown" && (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.6-7 10-7 10Z" />
        </svg>
      )}
    </span>
  );
}

/**
 * Premium hero composition: platform pillars with depth and soft motion.
 * Works in light + dark themes via CSS variables.
 */
export function HeroPlatformVisual({
  compact = false,
}: {
  compact?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (compact) return;
    const el = stageRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt({ x: py * -5, y: px * 7 });
    };
    const onLeave = () => setTilt({ x: 0, y: 0 });
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [compact]);

  const shown = compact ? pillars.slice(0, 2) : pillars;

  return (
    <div
      ref={stageRef}
      className={`hero-platform relative mx-auto w-full select-none ${
        compact ? "max-w-sm scale-[0.92] origin-center" : "max-w-lg"
      }`}
      style={{ perspective: compact ? "900px" : "1400px" } as CSSProperties}
    >
      {!compact && (
        <div
          className="pointer-events-none absolute -inset-8 rounded-[3rem] blur-3xl"
          style={{
            background:
              "radial-gradient(circle at 35% 25%, color-mix(in srgb, var(--moss) 28%, transparent), transparent 55%), radial-gradient(circle at 80% 70%, color-mix(in srgb, var(--wall) 22%, transparent), transparent 50%)",
          }}
          aria-hidden
        />
      )}

      <div
        className={`hero-platform-frame relative overflow-hidden rounded-[1.75rem] border border-border bg-surface shadow-[0_36px_70px_-32px_var(--shadow-color)] transition-transform duration-300 ease-out ${
          compact ? "p-3.5" : ""
        }`}
        style={{
          transform: compact
            ? undefined
            : `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background: `
              radial-gradient(ellipse at 12% 0%, color-mix(in srgb, var(--sand-deep) 80%, transparent), transparent 42%),
              linear-gradient(165deg, color-mix(in srgb, var(--surface) 92%, var(--sand)) 0%, var(--surface) 45%, color-mix(in srgb, var(--sand) 55%, var(--surface)) 100%)
            `,
          }}
        />
        {!compact && (
          <div
            className="hero-platform-shine pointer-events-none absolute -left-1/3 top-0 h-full w-1/2 skew-x-12 opacity-40"
            aria-hidden
          />
        )}

        <div
          className={`relative ${compact ? "p-1" : "p-5 sm:p-6"}`}
          style={{ transform: compact ? undefined : "translateZ(18px)" }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-moss">
                icandonate platform
              </p>
              <p
                className={`mt-1 font-display font-semibold tracking-tight text-wall ${
                  compact ? "text-lg" : "text-xl sm:text-2xl"
                }`}
              >
                Verified help, one place.
              </p>
              {!compact && (
                <p className="mt-1.5 max-w-[16rem] text-sm leading-relaxed text-ink-muted">
                  Books first. Fee assistance next. Medical on the way.
                </p>
              )}
            </div>
            {!compact && (
              <div className="hero-verify-ring relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-sand-deep/80">
                <span className="absolute inset-0 rounded-full border border-moss/30 hero-verify-pulse" />
                <span className="font-display text-[10px] font-bold uppercase leading-tight tracking-wide text-wall">
                  Trust
                  <br />
                  first
                </span>
              </div>
            )}
          </div>

          <div className={`space-y-2.5 ${compact ? "mt-3" : "mt-5"}`}>
            {shown.map((item, i) => (
              <article
                key={item.id}
                className="hero-pillar group flex items-start gap-3 rounded-2xl border border-border/80 bg-surface/90 p-3.5 shadow-[0_12px_28px_-22px_var(--shadow-color)] backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-wall/35"
                style={
                  {
                    animationDelay: item.delay,
                    transform: compact
                      ? undefined
                      : `translateZ(${12 + i * 6}px)`,
                  } as CSSProperties
                }
              >
                <Mark tone={item.tone} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                      {item.label}
                    </p>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        item.status === "Soon"
                          ? "bg-sand-deep text-ink-muted"
                          : "bg-wall text-sand dark:text-[#1f1813]"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-0.5 font-display text-[0.95rem] font-semibold text-ink">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                    {item.body}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {!compact && (
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-border/70 bg-sand-deep/60 px-3.5 py-3">
              <div className="flex -space-x-2" aria-hidden>
                {["A", "F", "S"].map((letter, i) => (
                  <span
                    key={letter}
                    className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface text-[10px] font-bold text-sand dark:text-[#1f1813]"
                    style={{
                      background: i === 1 ? "var(--moss)" : "var(--wall)",
                      zIndex: 3 - i,
                    }}
                  >
                    {letter}
                  </span>
                ))}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink">
                  Local · verified · private by default
                </p>
                <p className="text-[11px] text-ink-soft">
                  Built for Karachi schools and families
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
