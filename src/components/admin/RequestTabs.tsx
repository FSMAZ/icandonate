"use client";

import Link from "next/link";

export const REQUEST_TABS = [
  { id: "timeline", label: "Timeline" },
  { id: "documents", label: "Documents" },
  { id: "verification", label: "Verification" },
  { id: "payments", label: "Payments" },
  { id: "receipts", label: "Receipts" },
  { id: "comments", label: "Comments" },
  { id: "history", label: "History" },
] as const;

export type RequestTabId = (typeof REQUEST_TABS)[number]["id"];

export function RequestTabs({
  requestId,
  active,
}: {
  requestId: string;
  active: string;
}) {
  return (
    <div className="flex flex-wrap gap-1 border-b border-border pb-2">
      {REQUEST_TABS.map((tab) => {
        const isActive = active === tab.id;
        return (
          <Link
            key={tab.id}
            href={`/admin/requests/${requestId}?tab=${tab.id}`}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              isActive
                ? "bg-wall text-white"
                : "text-ink-muted hover:bg-sand/60 hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
