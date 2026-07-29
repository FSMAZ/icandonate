"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { LandingFooter } from "@/components/landing/LandingFooter";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMessages = pathname === "/messages" || pathname.startsWith("/messages/");

  return (
    <div
      className={
        isMessages
          ? "flex h-dvh flex-col overflow-hidden text-ink"
          : "flex min-h-screen flex-col text-ink"
      }
    >
      <AppNav />
      <div
        id="main-content"
        className={isMessages ? "min-h-0 flex-1 overflow-hidden" : "flex-1"}
      >
        {children}
      </div>
      {!isMessages ? <LandingFooter /> : null}
    </div>
  );
}
