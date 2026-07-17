"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "next-auth/react";

export function ShareContinue({ listingId }: { listingId: string }) {
  const { status } = useSession();
  const router = useRouter();
  const next = `/share/${listingId}`;
  const listingsHref = `/listings?view=${encodeURIComponent(listingId)}`;

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(listingsHref);
    }
  }, [status, router, listingsHref]);

  if (status === "authenticated" || status === "loading") {
    return (
      <p className="mt-6 text-sm text-ink-muted">
        {status === "loading" ? "Checking your account…" : "Opening listing…"}
      </p>
    );
  }

  return (
    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
      <Link
        href={`/signup?next=${encodeURIComponent(next)}`}
        className="btn-primary flex-1 text-center"
      >
        Create account to view
      </Link>
      <Link
        href={`/login?next=${encodeURIComponent(next)}`}
        className="btn-secondary flex-1 text-center"
      >
        Login
      </Link>
    </div>
  );
}
