import Link from "next/link";
import { HeroPlatformVisual } from "@/components/landing/HeroPlatformVisual";
import { BrandLogo } from "@/components/BrandLogo";

export function AuthShell({
  title,
  subtitle,
  children,
  mode = "login",
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  mode?: "login" | "signup";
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
            <BrandLogo size="lg" onDark priority />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-sand/75">
            Books and verified Assist in one trusted place. Local, private, and
            clear.
          </p>
        </div>

        <div className="auth-visual-shelf mx-auto w-full min-h-0 flex-1 overflow-hidden py-4">
          <HeroPlatformVisual compact />
        </div>

        <p className="shrink-0 text-center text-[11px] font-medium uppercase tracking-[0.14em] text-sand/55">
          {mode === "signup" ? "Create account · then verify email" : "Login · Books + Assist"}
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
            <h1 className="page-title sm:text-[2rem]">{title}</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              {subtitle}
            </p>
            <div className="panel mt-5">{children}</div>
          </div>
        </div>
      </section>
    </div>
  );
}
