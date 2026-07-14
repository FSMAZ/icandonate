"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";

type BookSpec = {
  id: string;
  color: string;
  spine: string;
  tip: string;
  edge: string;
  title: string;
  lean?: number;
  delay: number;
  height: number;
  width: number;
  band?: string;
  ribbon?: string;
  worn?: boolean;
};

const TOP_BOOKS: BookSpec[] = [
  {
    id: "t1",
    color: "#4e3d1c",
    spine: "#2f2512",
    tip: "#c9ae86",
    edge: "#f3e6cf",
    title: "Math IX",
    delay: 0.08,
    height: 122,
    width: 30,
    band: "#c4a574",
    ribbon: "#8b1e1e",
  },
  {
    id: "t2",
    color: "#7a3514",
    spine: "#4f220c",
    tip: "#e0b992",
    edge: "#f7edd8",
    title: "Urdu",
    lean: -11,
    delay: 0.22,
    height: 138,
    width: 34,
    worn: true,
  },
  {
    id: "t3",
    color: "#5c3a1c",
    spine: "#3a2410",
    tip: "#d4b896",
    edge: "#f0e4cd",
    title: "Science",
    delay: 0.36,
    height: 116,
    width: 28,
    band: "#6e5e2c",
    ribbon: "#6e5e2c",
  },
  {
    id: "t4",
    color: "#8a6a18",
    spine: "#5c4710",
    tip: "#ecd9a8",
    edge: "#faf0dc",
    title: "English",
    lean: 8,
    delay: 0.5,
    height: 146,
    width: 36,
    ribbon: "#654321",
  },
  {
    id: "t5",
    color: "#633f24",
    spine: "#3f2818",
    tip: "#dcbf9c",
    edge: "#f2e6d0",
    title: "Islamiyat",
    lean: -5,
    delay: 0.64,
    height: 128,
    width: 31,
    worn: true,
  },
];

const BOTTOM_BOOKS: BookSpec[] = [
  {
    id: "b1",
    color: "#635420",
    spine: "#3f3514",
    tip: "#d2c087",
    edge: "#f5ecd4",
    title: "Physics",
    delay: 0.78,
    height: 154,
    width: 33,
    band: "#c4a574",
  },
  {
    id: "b2",
    color: "#823c10",
    spine: "#55280a",
    tip: "#e8c09a",
    edge: "#f8eedc",
    title: "Chemistry",
    lean: -9,
    delay: 0.92,
    height: 168,
    width: 38,
    ribbon: "#a33b2b",
    worn: true,
  },
  {
    id: "b3",
    color: "#3f2f22",
    spine: "#261c15",
    tip: "#cbb090",
    edge: "#efe3cd",
    title: "History",
    delay: 1.05,
    height: 144,
    width: 29,
  },
  {
    id: "b4",
    color: "#9a7348",
    spine: "#6f5232",
    tip: "#f0d2a8",
    edge: "#fff6e6",
    title: "Biology",
    lean: 10,
    delay: 1.18,
    height: 176,
    width: 42,
    band: "#6e5e2c",
    ribbon: "#6b492b",
  },
  {
    id: "b5",
    color: "#6b492b",
    spine: "#45301c",
    tip: "#dfc4a4",
    edge: "#f4e8d4",
    title: "Geography",
    lean: -4,
    delay: 1.3,
    height: 156,
    width: 35,
    worn: true,
  },
  {
    id: "b6",
    color: "#6f5932",
    spine: "#473920",
    tip: "#e8d5aa",
    edge: "#faf1dd",
    title: "Pak Studies",
    delay: 1.42,
    height: 140,
    width: 31,
  },
  {
    id: "b7",
    color: "#52341c",
    spine: "#352110",
    tip: "#d5ba96",
    edge: "#f0e4ce",
    title: "Computer",
    lean: 6,
    delay: 1.54,
    height: 162,
    width: 34,
    ribbon: "#6e5e2c",
  },
];

function Book({ book }: { book: BookSpec }) {
  return (
    <div
      className="book-fall group/book relative origin-bottom"
      style={
        {
          "--fall-delay": `${book.delay}s`,
          "--lean": `${book.lean ?? 0}deg`,
          width: book.width,
          height: book.height,
        } as CSSProperties
      }
    >
      {/* Ground contact shadow */}
      <div className="book-contact-shadow" aria-hidden />

      <div
        className="book-surface book-bob absolute inset-0"
        style={{ transform: `rotate(${book.lean ?? 0}deg)` }}
      >
        {/* 3D block: left spine face */}
        <div
          className="absolute inset-y-0 left-0 w-[22%] rounded-l-[2px]"
          style={{
            background: `linear-gradient(90deg, ${book.spine} 0%, ${book.color} 100%)`,
            boxShadow: "inset 3px 0 6px rgba(0,0,0,0.35)",
          }}
        />

        {/* Front cover / main body */}
        <div
          className="absolute inset-y-0 left-[18%] right-[14%] overflow-hidden"
          style={{
            background: `
              linear-gradient(180deg, rgba(255,255,255,0.12) 0%, transparent 18%),
              linear-gradient(90deg, ${book.color} 0%, ${book.tip} 8%, ${book.color} 16%, ${book.color} 100%)
            `,
            boxShadow: `
              inset -1px 0 0 rgba(255,255,255,0.08),
              inset 1px 0 0 rgba(0,0,0,0.18)
            `,
          }}
        >
          {/* Leather / cloth weave */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.22]"
            style={{
              backgroundImage: `
                repeating-linear-gradient(0deg, transparent 0 3px, rgba(0,0,0,0.06) 3px 4px),
                repeating-linear-gradient(90deg, transparent 0 5px, rgba(255,255,255,0.03) 5px 6px)
              `,
            }}
          />

          {/* Wear scratches */}
          {book.worn && (
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage: `
                  linear-gradient(115deg, transparent 40%, rgba(255,255,255,0.08) 41%, transparent 42%),
                  linear-gradient(160deg, transparent 55%, rgba(0,0,0,0.12) 56%, transparent 57%)
                `,
              }}
            />
          )}

          {/* Gold bands */}
          {book.band && (
            <>
              <div
                className="absolute left-[10%] right-[10%] top-[16%] h-[3px] rounded-full"
                style={{
                  background: `linear-gradient(90deg, transparent, ${book.band}, transparent)`,
                  boxShadow: `0 0 6px ${book.band}55`,
                }}
              />
              <div
                className="absolute left-[14%] right-[14%] top-[20%] h-px"
                style={{ background: "rgba(255,245,220,0.35)" }}
              />
            </>
          )}

          {/* Embossed title */}
          <p
            className="absolute inset-x-[6%] top-[48%] text-center text-[7px] font-semibold tracking-[0.2em] sm:text-[8px]"
            style={{
              writingMode: "vertical-rl",
              transform: "translateY(-50%) rotate(180deg)",
              color: "rgba(243,235,224,0.92)",
              textShadow:
                "0 1px 0 rgba(0,0,0,0.45), 0 -1px 0 rgba(255,255,255,0.08)",
            }}
          >
            {book.title}
          </p>

          {/* Bottom gold line */}
          <div
            className="absolute bottom-[14%] left-[12%] right-[12%] h-px"
            style={{ background: "rgba(212,184,116,0.45)" }}
          />
        </div>

        {/* Page block (right edge) */}
        <div
          className="absolute inset-y-[4%] right-0 w-[16%] overflow-hidden rounded-r-[2px]"
          style={{
            background: `repeating-linear-gradient(
              180deg,
              ${book.edge} 0px,
              ${book.edge} 1.5px,
              #e5d7bc 1.5px,
              #e5d7bc 2.5px
            )`,
            boxShadow:
              "inset 3px 0 5px rgba(0,0,0,0.14), 2px 0 4px rgba(0,0,0,0.15)",
            transform: "perspective(40px) rotateY(-8deg)",
            transformOrigin: "left center",
          }}
        >
          <div className="page-flutter absolute inset-0" />
        </div>

        {/* Top board thickness */}
        <div
          className="absolute left-[18%] right-[14%] top-0 h-[3px]"
          style={{
            background: `linear-gradient(90deg, ${book.spine}, ${book.tip})`,
            opacity: 0.85,
          }}
        />

        {/* Ribbon bookmark */}
        {book.ribbon && (
          <div
            className="book-ribbon absolute -bottom-5 left-1/2 z-10 h-7 w-[5px] -translate-x-1/2"
            style={{
              background: `linear-gradient(180deg, ${book.ribbon}, ${book.ribbon}cc)`,
              clipPath: "polygon(0 0, 100% 0, 100% 78%, 50% 100%, 0 78%)",
              boxShadow: "1px 2px 4px rgba(0,0,0,0.25)",
              animationDelay: `${book.delay + 1.5}s`,
            }}
          />
        )}

        {/* Specular gloss */}
        <div className="book-shine pointer-events-none absolute inset-0 rounded-[2px]" />

        {/* Outer depth shadow on body */}
        <div
          className="pointer-events-none absolute inset-0 rounded-[2px]"
          style={{
            boxShadow: `
              3px 6px 0 rgba(0,0,0,0.12),
              6px 14px 22px rgba(0,0,0,0.38),
              inset 0 1px 0 rgba(255,255,255,0.1)
            `,
          }}
        />
      </div>
    </div>
  );
}

function ShelfPlank() {
  return (
    <div className="relative z-10 mt-0.5">
      <div
        className="shelf-plank relative h-4 overflow-hidden rounded-[3px]"
        style={{
          background:
            "linear-gradient(180deg, #f0d9b0 0%, #d4b07a 22%, #b88954 55%, #8f6540 82%, #6a4a2e 100%)",
          boxShadow:
            "0 12px 20px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -2px 4px rgba(0,0,0,0.25)",
        }}
      >
        {/* Wood rings */}
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage: `
              repeating-linear-gradient(90deg, transparent 0 22px, rgba(90,60,30,0.12) 22px 23px),
              repeating-linear-gradient(95deg, transparent 0 41px, rgba(255,230,190,0.08) 41px 43px)
            `,
          }}
        />
        {/* Brass screws */}
        <span className="brass-screw absolute left-3 top-1/2 -translate-y-1/2" />
        <span className="brass-screw absolute right-3 top-1/2 -translate-y-1/2" />
      </div>
      <div className="mx-auto mt-[2px] h-3 w-[95%] rounded-b-md bg-gradient-to-b from-[#4a301c] to-[#2a1a10] shadow-[inset_0_4px_8px_rgba(0,0,0,0.55)]" />
      <div className="pointer-events-none absolute -top-3 left-[5%] right-[5%] h-4 rounded-full bg-black/35 blur-md" />
    </div>
  );
}

function FallingPage({ delay, left }: { delay: number; left: string }) {
  return (
    <span
      className="falling-page"
      style={{ left, animationDelay: `${delay}s` } as CSSProperties}
      aria-hidden
    />
  );
}

export function AnimatedBookshelf({ compact = false }: { compact?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (compact) return;
    const el = stageRef.current;
    if (!el) return;

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt({ x: py * -6, y: px * 8 });
    };
    const onLeave = () => setTilt({ x: 0, y: 0 });

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [compact]);

  return (
    <div
      ref={stageRef}
      className={`bookshelf-stage relative mx-auto w-full select-none ${
        compact ? "max-w-sm overflow-hidden px-1" : "max-w-lg"
      }`}
      style={{ perspective: compact ? "900px" : "1200px" } as CSSProperties}
    >
      {/* Volumetric glow */}
      <div
        className={`pointer-events-none absolute rounded-[3rem] blur-3xl ${
          compact ? "inset-0" : "-inset-10"
        }`}
        style={{
          background:
            "radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--moss) 35%, transparent), transparent 65%)",
        }}
      />

      {!compact && (
        <>
          {Array.from({ length: 8 }).map((_, i) => (
            <span
              key={i}
              className={`shelf-mote shelf-mote-${(i % 4) + 1}`}
              style={{ animationDelay: `${i * 0.45}s` }}
              aria-hidden
            />
          ))}
          <FallingPage delay={1.8} left="22%" />
          <FallingPage delay={2.6} left="58%" />
          <FallingPage delay={3.4} left="40%" />
        </>
      )}

      {/* Social chip */}
      {!compact && (
        <div className="absolute -left-1 top-3 z-30 animate-float-soft rounded-2xl border border-border bg-surface/95 px-3 py-2 shadow-[0_16px_36px_-16px_rgba(101,67,33,0.65)] backdrop-blur-sm sm:-left-8 sm:top-6">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {["A", "S", "M"].map((letter, i) => (
                <span
                  key={letter}
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface text-[10px] font-bold text-sand"
                  style={{
                    background: i === 1 ? "var(--moss)" : "var(--wall)",
                    zIndex: 3 - i,
                  }}
                >
                  {letter}
                </span>
              ))}
            </div>
            <div>
              <p className="text-xs font-semibold text-ink">Local readers</p>
              <p className="text-[10px] text-ink-soft">Sharing this week</p>
            </div>
          </div>
        </div>
      )}

      {/* Side stack */}
      {!compact && (
        <div className="book-stack absolute -right-2 bottom-28 z-30 hidden sm:-right-5 sm:block">
          <div className="stack-book stack-book-1" />
          <div className="stack-book stack-book-2" />
          <div className="stack-book stack-book-3" />
          <div className="stack-book stack-book-4" />
        </div>
      )}

      {/* Cabinet with parallax tilt */}
      <div
        className={`bookshelf-frame relative overflow-hidden rounded-[1.9rem] border border-[#2c1c10] transition-transform duration-300 ease-out ${
          compact ? "scale-[0.92] p-3 pb-4 origin-center" : "p-4 pb-5 sm:p-6"
        }`}
        style={{
          transform: compact
            ? undefined
            : `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transformStyle: "preserve-3d",
          boxShadow:
            "0 40px 80px -28px rgba(40,24,12,0.9), inset 0 1px 0 rgba(255,220,170,0.15)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse at 30% 20%, rgba(160,110,60,0.35), transparent 50%),
              radial-gradient(ellipse at 80% 80%, rgba(40,24,12,0.55), transparent 45%),
              linear-gradient(165deg, #8f5e38 0%, #654321 35%, #473018 70%, #2a1a10 100%)
            `,
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-55 mix-blend-overlay"
          style={{
            backgroundImage: `
              repeating-linear-gradient(88deg, transparent 0 15px, rgba(0,0,0,0.08) 15px 16px),
              repeating-linear-gradient(0deg, transparent 0 25px, rgba(255,230,190,0.04) 25px 26px),
              radial-gradient(circle at 20% 40%, rgba(90,55,25,0.35) 0 8px, transparent 9px),
              radial-gradient(circle at 70% 65%, rgba(70,42,18,0.3) 0 6px, transparent 7px)
            `,
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, transparent 40%, rgba(20,10,5,0.45) 100%)",
          }}
        />
        <div className="bookshelf-light pointer-events-none absolute inset-0" />

        {!compact && (
          <div
            className="lamp-glow pointer-events-none absolute -left-6 -top-8 h-40 w-40 rounded-full blur-2xl"
            aria-hidden
          />
        )}

        <div className="relative" style={{ transform: compact ? undefined : "translateZ(20px)" }}>
          <div className="mb-2 flex gap-1">
            <div className="h-2 flex-1 rounded-sm bg-[#2a1a10]/90 shadow-inner" />
            <div className="h-2 w-8 rounded-sm bg-[#3d2816]" />
            <div className="h-2 flex-1 rounded-sm bg-[#2a1a10]/90 shadow-inner" />
          </div>

          <div
            className={`relative mb-1 flex items-end justify-center gap-1 sm:gap-1.5 ${
              compact ? "h-[120px]" : "h-[155px]"
            }`}
          >
            {TOP_BOOKS.map((book) => (
              <Book key={book.id} book={book} />
            ))}
          </div>
          <ShelfPlank />

          <div
            className={`relative mt-5 mb-1 flex items-end justify-center gap-1 sm:gap-1.5 ${
              compact ? "h-[150px]" : "h-[190px]"
            }`}
          >
            {BOTTOM_BOOKS.map((book) => (
              <Book key={book.id} book={book} />
            ))}
          </div>
          <ShelfPlank />

          <p className="mt-3 text-center text-[11px] font-medium uppercase tracking-[0.16em] text-sand/65">
            School books · shared next door
          </p>
        </div>
      </div>
    </div>
  );
}
