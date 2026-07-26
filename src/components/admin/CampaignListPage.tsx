"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  RequestTable,
  type RequestRow,
} from "@/components/admin/RequestTable";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  EmptyState,
  ErrorState,
} from "@/components/ui/StatePanel";

export function CampaignListPage({
  title,
  description,
  query,
  tab,
  empty,
}: {
  title: string;
  description?: string;
  query: string;
  tab?: string;
  empty?: string;
}) {
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await fetch(`/api/admin/assist/campaigns?${query}`, {
      cache: "no-store",
    });
    if (res.status === 401 || res.status === 403) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    const json = await res.json();
    if (!res.ok) setError(json.error || "Failed to load");
    else setRows(json.campaigns ?? []);
    setLoading(false);
  }, [query]);

  useEffect(() => {
    void load();
  }, [load]);

  if (forbidden) {
    return (
      <main>
        <ErrorState
          title="Admin access required"
          description="Sign in with an admin account to view this queue."
          actions={[{ label: "Go to dashboard", href: "/dashboard" }]}
        />
      </main>
    );
  }

  return (
    <main>
      <AdminPageHeader title={title} description={description} />
      {error ? (
        <div className="mb-4">
          <ErrorState
            title="Could not load requests"
            description={error}
            actions={[{ label: "Retry", onClick: () => void load() }]}
          />
        </div>
      ) : null}
      {loading ? (
        <div
          className="space-y-3"
          role="status"
          aria-label="Loading requests"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-border bg-surface p-4"
            >
              <Skeleton className="h-3 w-28 rounded-md" />
              <Skeleton className="mt-3 h-5 w-2/3 rounded-md" />
              <Skeleton className="mt-2 h-3 w-1/2 rounded-md" />
            </div>
          ))}
          <span className="sr-only">Loading…</span>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title={empty || "Nothing here yet"}
          description="When campaigns match this filter, they will show up in this list."
        />
      ) : (
        <RequestTable rows={rows} tab={tab} empty={empty} />
      )}
    </main>
  );
}
