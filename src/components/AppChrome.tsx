"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AppNav } from "@/components/AppNav";
import { LandingFooter } from "@/components/landing/LandingFooter";

const PROFILE_ALLOW = ["/complete-profile", "/settings"];

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const isMessages =
    pathname === "/messages" || pathname.startsWith("/messages/");
  const needsPhone = Boolean(session?.user?.needsPhone);
  const onAllowed = PROFILE_ALLOW.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  useEffect(() => {
    if (status !== "authenticated") return;
    if (needsPhone && !onAllowed) {
      router.replace("/complete-profile");
    }
  }, [status, needsPhone, onAllowed, router]);

  if (status === "authenticated" && needsPhone && !onAllowed) {
    return (
      <div className="flex min-h-screen flex-col text-ink">
        <AppNav />
        <main className="page muted flex-1">Opening profile setup…</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col text-ink">
      <AppNav />
      <div
        id="main-content"
        className={isMessages ? "flex min-h-0 flex-1 flex-col" : "flex-1"}
      >
        {children}
      </div>
      {!needsPhone || onAllowed ? <LandingFooter /> : null}
    </div>
  );
}
