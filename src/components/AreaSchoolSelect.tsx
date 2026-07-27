"use client";

import { useCallback, useEffect, useState } from "react";
import { SCHOOL_BOARDS } from "@/lib/config";

type Area = {
  id: string;
  name: string;
  district: string;
  town: string;
  type: string;
};

type School = {
  id: string;
  name: string;
  board: string | null;
  areaId: string;
};

export function AreaSelect({
  value,
  onChange,
  disabled,
  error,
}: {
  value: string;
  onChange: (areaId: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const res = await fetch("/api/areas", { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load areas");
        if (!cancelled) setAreas(json.areas ?? []);
      } catch (e) {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : "Failed to load areas");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="label-text">Area</span>
      <select
        className="input"
        value={value}
        disabled={disabled || loading}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">
          {loading ? "Loading areas…" : "Select area"}
        </option>
        {(() => {
          const byTown = new Map<string, Area[]>();
          for (const a of areas) {
            let town = (a.town || a.district || "Other").trim() || "Other";
            if (town.toLowerCase() === "karachi") {
              town = a.district?.trim() || "Other";
            }
            const list = byTown.get(town) ?? [];
            list.push(a);
            byTown.set(town, list);
          }
          return Array.from(byTown.entries()).map(([town, list]) => (
            <optgroup key={town} label={town}>
              {list.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </optgroup>
          ));
        })()}
      </select>
      {(error || loadError) && (
        <span className="error-text">{error || loadError}</span>
      )}
    </label>
  );
}

export function SchoolSelect({
  areaId,
  value,
  onChange,
  onSchoolMeta,
  disabled,
  error,
}: {
  areaId: string;
  value: string;
  onChange: (schoolId: string) => void;
  /** Pass school name when selection changes (for legacy listing.school string). */
  onSchoolMeta?: (school: School | null) => void;
  disabled?: boolean;
  error?: string;
}) {
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState("");
  const [addBoard, setAddBoard] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [addError, setAddError] = useState("");

  const loadSchools = useCallback(async (id: string) => {
    if (!id) {
      setSchools([]);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch(`/api/schools?areaId=${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load schools");
      setSchools(json.schools ?? []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load schools");
      setSchools([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setShowAdd(false);
    setToast("");
    setAddError("");
    onChange("");
    onSchoolMeta?.(null);
    loadSchools(areaId);
    // intentionally reset school when area changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaId, loadSchools]);

  async function submitSchool(e: React.FormEvent) {
    e.preventDefault();
    setAddError("");
    setToast("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          areaId,
          name: addName,
          board: addBoard || null,
        }),
      });
      const json = await res.json();
      if (res.status === 409 && json.match) {
        setAddError(
          `Similar school already listed: “${json.match.name}”. Pick it from the list after approval if pending.`,
        );
        return;
      }
      if (!res.ok) {
        setAddError(json.error ?? "Could not submit school");
        return;
      }
      setToast(json.message ?? "Submitted for review");
      setAddName("");
      setAddBoard("");
      setShowAdd(false);
      onChange("");
      onSchoolMeta?.(null);
    } catch {
      setAddError("Could not submit school");
    } finally {
      setSubmitting(false);
    }
  }

  const empty = !loading && areaId && schools.length === 0;

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="label-text">School</span>
        <select
          className="input"
          value={value}
          disabled={disabled || !areaId || loading}
          onChange={(e) => {
            const id = e.target.value;
            onChange(id);
            const meta = schools.find((s) => s.id === id) ?? null;
            onSchoolMeta?.(meta);
          }}
        >
          <option value="">
            {!areaId
              ? "Select an area first"
              : loading
                ? "Loading schools…"
                : "Select school"}
          </option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {(error || loadError) && (
          <span className="error-text">{error || loadError}</span>
        )}
      </label>

      {areaId && (
        <div className="rounded-xl border border-border/70 bg-sand/40 px-3 py-2.5">
          {!showAdd ? (
            <button
              type="button"
              className="text-sm font-semibold text-wall underline-offset-2 hover:underline"
              onClick={() => setShowAdd(true)}
            >
              {empty
                ? "No schools listed yet - add your school"
                : "Can't find your school? Add it"}
            </button>
          ) : (
            <form onSubmit={submitSchool} className="flex flex-col gap-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-moss">
                Submit for verification
              </p>
              <input
                className="input"
                placeholder="Complete school name"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                required
                minLength={3}
              />
              <select
                className="input"
                value={addBoard}
                onChange={(e) => setAddBoard(e.target.value)}
              >
                <option value="">Board (optional)</option>
                {SCHOOL_BOARDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              {addError && <span className="error-text">{addError}</span>}
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary !min-h-10 !px-4 !py-2 text-sm"
                >
                  {submitting ? "Submitting…" : "Submit school"}
                </button>
                <button
                  type="button"
                  className="btn-secondary !min-h-10 !px-4 !py-2 text-sm"
                  onClick={() => {
                    setShowAdd(false);
                    setAddError("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          {toast && (
            <p className="mt-2 rounded-lg bg-sand-deep px-2.5 py-2 text-sm text-ink">
              {toast}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
