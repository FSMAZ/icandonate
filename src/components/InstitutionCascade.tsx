"use client";

import { useCallback, useEffect, useState } from "react";
import {
  INSTITUTION_TYPES,
  LISTING_CITY,
  SCHOOL_BOARDS,
  SCHOOL_GRADES,
  institutionLabel,
  type InstitutionTypeValue,
} from "@/lib/config";

export type InstitutionOption = {
  id: string;
  name: string;
  type: string;
  areaId: string;
  area: { id: string; name: string };
};

export type InstitutionFilterValue = {
  institutionType: InstitutionTypeValue | "";
  schoolId: string;
  grade: string;
};

type Area = {
  id: string;
  name: string;
  district: string;
};

type Props = {
  mode: "filter" | "form";
  value: InstitutionFilterValue;
  onChange: (next: InstitutionFilterValue) => void;
  /** Extra errors for form mode */
  errors?: {
    institutionType?: string;
    schoolId?: string;
    grade?: string;
  };
  disabled?: boolean;
  /** Include price filter slot externally - this component only handles place cascade */
  showAddInstitution?: boolean;
};

export function InstitutionCascade({
  mode,
  value,
  onChange,
  errors,
  disabled,
  showAddInstitution = true,
}: Props) {
  const [institutions, setInstitutions] = useState<InstitutionOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [areas, setAreas] = useState<Area[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [addAreaId, setAddAreaId] = useState("");
  const [addName, setAddName] = useState("");
  const [addBoard, setAddBoard] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [addError, setAddError] = useState("");

  const isOther = value.institutionType === "OTHER";
  const isSchool = value.institutionType === "SCHOOL";
  const needsInstitution =
    value.institutionType && value.institutionType !== "OTHER";

  const loadInstitutions = useCallback(async (type: string) => {
    if (!type || type === "OTHER") {
      setInstitutions([]);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch(
        `/api/schools?type=${encodeURIComponent(type)}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load");
      setInstitutions(json.schools ?? []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load");
      setInstitutions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInstitutions(value.institutionType);
  }, [value.institutionType, loadInstitutions]);

  useEffect(() => {
    if (!showAddInstitution || mode !== "form") return;
    let cancelled = false;
    async function loadAreas() {
      try {
        const res = await fetch("/api/areas", { cache: "no-store" });
        const json = await res.json();
        if (!cancelled && res.ok) setAreas(json.areas ?? []);
      } catch {
        // ignore
      }
    }
    loadAreas();
    return () => {
      cancelled = true;
    };
  }, [showAddInstitution, mode]);

  function setType(institutionType: InstitutionTypeValue | "") {
    onChange({
      institutionType,
      schoolId: "",
      grade: "",
    });
    setShowAdd(false);
    setToast("");
  }

  function setSchoolId(schoolId: string) {
    onChange({ ...value, schoolId });
  }

  function setGrade(grade: string) {
    onChange({ ...value, grade });
  }

  async function submitInstitution(e: React.FormEvent) {
    e.preventDefault();
    if (!needsInstitution || value.institutionType === "OTHER") return;
    setAddError("");
    setToast("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          areaId: addAreaId,
          name: addName,
          board: addBoard || null,
          type: value.institutionType,
        }),
      });
      const json = await res.json();
      if (res.status === 409 && json.match) {
        setAddError(
          `Similar already listed: “${json.match.name}”. Pick it after approval if pending.`,
        );
        return;
      }
      if (!res.ok) {
        setAddError(json.error ?? "Could not submit");
        return;
      }
      setToast(json.message ?? "Submitted for review");
      setAddName("");
      setAddBoard("");
      setAddAreaId("");
      setShowAdd(false);
    } catch {
      setAddError("Could not submit");
    } finally {
      setSubmitting(false);
    }
  }

  const anyLabel = mode === "filter";

  return (
    <div className="contents">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="label-text">City</span>
        <input className="input bg-sand/50" value={LISTING_CITY} disabled readOnly />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="label-text">Type</span>
        <select
          className="input"
          value={value.institutionType}
          disabled={disabled}
          onChange={(e) =>
            setType(e.target.value as InstitutionTypeValue | "")
          }
        >
          <option value="">
            {anyLabel ? "All types" : "Select type"}
          </option>
          {INSTITUTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        {errors?.institutionType && (
          <span className="error-text">{errors.institutionType}</span>
        )}
      </label>

      {needsInstitution && (
        <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">
              {value.institutionType === "SCHOOL"
                ? "School"
                : value.institutionType === "COLLEGE"
                  ? "College"
                  : value.institutionType === "UNIVERSITY"
                    ? "University"
                    : "Institute"}
            </span>
            <select
              className="input"
              value={value.schoolId}
              disabled={disabled || loading}
              onChange={(e) => setSchoolId(e.target.value)}
            >
              <option value="">
                {loading
                  ? "Loading…"
                  : anyLabel
                    ? "All"
                    : "Select"}
              </option>
              {institutions.map((s) => (
                <option key={s.id} value={s.id}>
                  {institutionLabel(s.name, s.area.name)}
                </option>
              ))}
            </select>
            {(errors?.schoolId || loadError) && (
              <span className="error-text">
                {errors?.schoolId || loadError}
              </span>
            )}
          </label>

          {mode === "form" && showAddInstitution && (
            <div className="rounded-xl border border-border/70 bg-sand/40 px-3 py-2.5">
              {!showAdd ? (
                <button
                  type="button"
                  className="text-sm font-semibold text-wall underline-offset-2 hover:underline"
                  onClick={() => setShowAdd(true)}
                >
                  Can&apos;t find yours? Add it
                </button>
              ) : (
                <form
                  onSubmit={submitInstitution}
                  className="flex flex-col gap-2.5"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-moss">
                    Submit for verification
                  </p>
                  <select
                    className="input"
                    value={addAreaId}
                    onChange={(e) => setAddAreaId(e.target.value)}
                    required
                  >
                    <option value="">Area</option>
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.district})
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    placeholder="Full name"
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
                      {submitting ? "Submitting…" : "Submit"}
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
      )}

      {isSchool && (
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label-text">Class</span>
          <select
            className="input"
            value={value.grade}
            disabled={disabled}
            onChange={(e) => setGrade(e.target.value)}
          >
            <option value="">
              {anyLabel ? "All classes" : "Select class"}
            </option>
            {SCHOOL_GRADES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          {errors?.grade && (
            <span className="error-text">{errors.grade}</span>
          )}
        </label>
      )}

      {isOther && mode === "form" && (
        <p className="text-sm text-ink-muted sm:col-span-2">
          Other / Home - no institution or class needed.
        </p>
      )}
    </div>
  );
}
