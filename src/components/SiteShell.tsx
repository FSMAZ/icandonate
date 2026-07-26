"use client";

import { useSession } from "next-auth/react";
import { AppNav } from "@/components/AppNav";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";

/**
 * Public pages that should keep the logged-in top menu when the user has a session.
 */
export function SiteShell({
  children,
  narrow = false,
}: {
  children: React.ReactNode;
  narrow?: boolean;
}) {
  const { data: session, status } = useSession();
  const loggedIn = status === "authenticated" && Boolean(session?.user);

  const width = narrow ? "max-w-2xl" : "max-w-5xl";

  if (loggedIn) {
    return (
      <div className="min-h-screen text-ink">
        <AppNav />
        <main
          id="main-content"
          className={`mx-auto ${width} px-4 pb-20 pt-8 sm:px-6`}
        >
          {children}
        </main>
        <LandingFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-ink">
      <LandingHeader />
      <main
        id="main-content"
        className={`mx-auto ${width} px-4 pb-20 pt-[6.5rem] sm:px-6`}
      >
        {children}
      </main>
      <LandingFooter />
    </div>
  );
}
