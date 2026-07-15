import Link from "next/link";
import { AnimatedBookshelf } from "@/components/landing/AnimatedBookshelf";
import { BrandLogo } from "@/components/BrandLogo";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="auth-shell">
      <aside className="auth-visual">
        <div className="shrink-0">
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-sand/70 transition hover:text-sand"
          >
            <span aria-hidden>←</span>
            Back
          </Link>
          <Link href="/" className="inline-flex" aria-label="icandonate home">
            <BrandLogo size="md" onDark priority />
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-sand/75">
            Neighbourhood help: school books first, privacy by default.
          </p>
        </div>

        <div className="auth-visual-shelf mx-auto w-full min-h-0 flex-1 overflow-hidden py-4">
          <AnimatedBookshelf compact />
        </div>

        <p className="shrink-0 text-xs tracking-wide text-sand/55">
          Premium local product · Wall & moss theme
        </p>
      </aside>

      <section className="auth-form">
        <div className="auth-form-scroll">
          <div className="auth-form-inner">
            <Link
              href="/"
              className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition hover:text-wall"
            >
              <span aria-hidden>←</span>
              Back to home
            </Link>
            <div className="mb-5 lg:hidden">
              <BrandLogo size="md" />
            </div>
            <div className="mb-3 h-1.5 w-14 rounded-full bg-gradient-to-r from-wall via-brown to-moss" />
            <h1 className="font-display text-3xl font-semibold text-wall sm:text-[2rem]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>
            <div className="panel mt-5">{children}</div>
          </div>
        </div>
      </section>
    </div>
  );
}
