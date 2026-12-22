"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/pending", label: "Assist queue" },
  { href: "/admin/approved", label: "Live campaigns" },
  { href: "/admin/education", label: "Education" },
  { href: "/admin/medical", label: "Medical" },
  { href: "/admin/books", label: "Book listings" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/receipts", label: "Receipts" },
  { href: "/admin/schools", label: "Schools" },
  { href: "/admin/careers", label: "Teacher jobs" },
  { href: "/admin/hospitals", label: "Hospitals" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/audit", label: "Audit" },
] as const;

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname() || "/admin";

  return (
    <nav
      className={
        compact
          ? "flex gap-1"
          : "space-y-0.5"
      }
    >
      {NAV.map((item) => {
        const active = isActive(
          pathname,
          item.href,
          "exact" in item && item.exact,
        );
        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              compact
                ? `whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-wall text-white"
                      : "bg-sand/70 text-ink-muted hover:text-ink"
                  }`
                : `block rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-wall/10 text-wall"
                      : "text-ink-muted hover:bg-sand/60 hover:text-ink"
                  }`
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
