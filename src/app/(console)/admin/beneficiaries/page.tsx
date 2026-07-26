"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Beneficiary = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  _count: { campaigns: number };
  campaigns: { id: string; title: string; type: string; status: string }[];
};

export default function AdminBeneficiariesPage() {
  const [rows, setRows] = useState<Beneficiary[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/admin/beneficiaries", {
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        setForbidden(true);
        return;
      }
      const json = await res.json();
      if (!res.ok) setError(json.error || "Failed");
      else setRows(json.beneficiaries ?? []);
    }
    void load();
  }, []);

  if (forbidden) {
    return <p className="text-ink-muted">Admin access required.</p>;
  }

  return (
    <main>
      <AdminPageHeader
        title="Beneficiaries"
        description="People linked to assistance campaigns."
      />
      {error ? <p className="error-text mb-3">{error}</p> : null}
      <ul className="space-y-2">
        {rows.length === 0 ? (
          <li className="text-sm text-ink-muted">No beneficiaries.</li>
        ) : (
          rows.map((b) => (
            <li
              key={b.id}
              className="rounded-xl border border-border/70 px-3 py-3 text-sm"
            >
              <p className="font-semibold">{b.fullName}</p>
              <p className="text-xs text-ink-muted">
                {b.city}
                {b.phone ? ` · ${b.phone}` : ""}
                {b.email ? ` · ${b.email}` : ""} · {b._count.campaigns}{" "}
                campaigns
              </p>
              <div className="mt-1 flex flex-wrap gap-2 text-xs">
                {b.campaigns.map((c) => (
                  <Link
                    key={c.id}
                    href={`/admin/requests/${c.id}`}
                    className="text-wall underline"
                  >
                    {c.title} ({c.status})
                  </Link>
                ))}
              </div>
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
