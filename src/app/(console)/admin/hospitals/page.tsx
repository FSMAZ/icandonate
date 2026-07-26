"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Hospital = {
  id: string;
  name: string;
  address: string;
  phone: string;
  city: string;
  isActive: boolean;
  _count: { campaigns: number };
};

export default function AdminHospitalsPage() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/hospitals", { cache: "no-store" });
    if (res.status === 401 || res.status === 403) {
      setForbidden(true);
      return;
    }
    const json = await res.json();
    if (!res.ok) setError(json.error || "Failed");
    else setHospitals(json.hospitals ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createHospital(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/hospitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, address }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setName("");
      setPhone("");
      setAddress("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(h: Hospital) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/hospitals/${h.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: h.name,
          isActive: !h.isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  if (forbidden) {
    return <p className="text-ink-muted">Admin access required.</p>;
  }

  return (
    <main>
      <AdminPageHeader
        title="Hospitals"
        description="Institutions used for medical assistance campaigns."
      />
      {error ? <p className="error-text mb-3">{error}</p> : null}

      <form
        onSubmit={createHospital}
        className="mb-6 grid gap-2 rounded-2xl border border-border bg-sand/40 p-4 sm:grid-cols-2"
      >
        <input
          className="input"
          placeholder="Hospital name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className="input"
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <input
          className="input sm:col-span-2"
          placeholder="Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
        <button type="submit" className="btn-primary text-sm" disabled={busy}>
          Add hospital
        </button>
      </form>

      <ul className="space-y-2">
        {hospitals.map((h) => (
          <li
            key={h.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-3 text-sm"
          >
            <div>
              <p className="font-semibold">{h.name}</p>
              <p className="text-xs text-ink-muted">
                {h.city}
                {h.phone ? ` · ${h.phone}` : ""} · {h._count.campaigns}{" "}
                campaigns · {h.isActive ? "Active" : "Inactive"}
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary text-sm"
              disabled={busy}
              onClick={() => void toggleActive(h)}
            >
              {h.isActive ? "Deactivate" : "Activate"}
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
