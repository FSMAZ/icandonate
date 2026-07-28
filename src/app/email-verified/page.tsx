import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const metadata: Metadata = {
  title: "Email verified",
  description: "Your icandonate email address has been confirmed.",
  robots: { index: false, follow: false },
};

export default function EmailVerifiedPage({
  searchParams,
}: {
  searchParams?: { status?: string };
}) {
  const status = searchParams?.status || "ok";
  const ok = status === "ok";

  return (
    <SiteShell narrow>
      <div className="panel mt-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
          {ok ? "Success" : "Verification"}
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-wall">
          {ok ? "Email verified" : "Link not valid"}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          {ok
            ? "Your email is confirmed. You can log in and start listing books or browsing assistance."
            : "This verification link is missing, invalid, or expired. Sign up again or request help from Contact Us."}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {ok ? (
            <Link href="/login?registered=1" className="btn-primary">
              Log in
            </Link>
          ) : (
            <>
              <Link href="/signup" className="btn-primary">
                Sign up again
              </Link>
              <Link href="/contact" className="btn-secondary">
                Contact Us
              </Link>
            </>
          )}
          <Link href="/" className="btn-secondary">
            Home
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
