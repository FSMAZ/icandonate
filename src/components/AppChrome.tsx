"use client";

import { usePathname } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { LandingFooter } from "@/components/landing/LandingFooter";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMessages = pathname === "/messages" || pathname.startsWith("/messages/");

  return (
    <div className="flex min-h-screen flex-col text-ink">
      <AppNav />
      <div
        id="main-content"
        className={isMessages ? "flex min-h-0 flex-1 flex-col" : "flex-1"}
      >
        {children}
      </div>
      <LandingFooter />
    </div>
  );
}
