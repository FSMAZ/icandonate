"use client";

import { useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Log = {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  createdAt: string;
  actor?: { name: string; email: string } | null;
};

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [total, setTotal] = useState(0);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/admin/audit", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        setForbidden(true);
        return;
      }
      const json = await res.json();
      if (!res.ok) setError(json.error || "Failed");
      else {
        setLogs(json.logs ?? []);
        setTotal(json.total ?? 0);
      }
    }
    void load();
  }, []);

  if (forbidden) {
    return <p className="text-ink-muted">Admin access required.</p>;
  }

  return (
    <main>
      <AdminPageHeader
        title="Audit Logs"
        description={`${total} recorded actions across campaigns, payments, and verification.`}
      />
      {error ? <p className="error-text mb-3">{error}</p> : null}
      <ul className="space-y-2">
        {logs.length === 0 ? (
          <li className="text-sm text-ink-muted">No audit logs yet.</li>
        ) : (
          logs.map((log) => (
            <li
              key={log.id}
              className="rounded-xl border border-border/60 px-3 py-2 text-sm"
            >
              <p className="font-semibold">{log.action}</p>
              <p className="text-xs text-ink-muted">
                {log.entityType} · {log.entityId}
                {log.actor?.name ? ` · ${log.actor.name}` : ""}
              </p>
              <p className="text-[11px] text-ink-soft">
                {new Date(log.createdAt).toLocaleString()}
              </p>
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
