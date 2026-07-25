"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  INSTITUTION_TYPES,
  LISTING_CITY,
  SCHOOL_BOARDS,
  SCHOOL_GRADES,
  type InstitutionTypeValue,
} from "@/lib/config";

export type InstitutionOption = {
  id: string;
  name: string;
  type: string;
  board: string | null;
  externalCode?: string | null;
  areaId: string;
  area: { id: string; name: string; district?: string };
};

export type InstitutionFilterValue = {
  district: string;
  areaId: string;
  institutionType: InstitutionTypeValue | "";
  schoolId: string;
  grade: string;
  schoolQ: string;
};

type Area = {
  id: string;
  name: string;
  district: string;
  town?: string;
};

type Props = {
  mode: "filter" | "form";
  value: InstitutionFilterValue;
  onChange: (next: InstitutionFilterValue) => void;
  errors?: {
    institutionType?: string;
    schoolId?: string;
    grade?: string;
    areaId?: string;
  };
  disabled?: boolean;
  showAddInstitution?: boolean;
};

function schoolDisplayName(name: string) {
  return name.replace(/\s*\((Boys|Girls)\)\s*$/i, "").trim() || name;
}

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
  const [districts, setDistricts] = useState<string[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [areasLoading, setAreasLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [addAreaId, setAddAreaId] = useState("");
  const [addName, setAddName] = useState("");
  const [addBoard, setAddBoard] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [addError, setAddError] = useState("");
  const [searchInput, setSearchInput] = useState(value.schoolQ || "");

  const isOther = value.institutionType === "OTHER";
  const isSchool = value.institutionType === "SCHOOL";
  const needsInstitution =
    Boolean(value.institutionType) && value.institutionType !== "OTHER";
  const areaReady = Boolean(value.areaId);
  const selectedSchool = useMemo(
    () => institutions.find((s) => s.id === value.schoolId) ?? null,
    [institutions, value.schoolId],
  );

  useEffect(() => {
    setSearchInput(value.schoolQ || "");
  }, [value.schoolQ]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== value.schoolQ) {
        onChange({ ...value, schoolQ: searchInput, schoolId: "" });
      }
    }, 280);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    async function loadMeta() {
      try {
        const res = await fetch("/api/areas", { cache: "no-store" });
        const json = await res.json();
        if (!cancelled && res.ok) {
          setDistricts(json.districts ?? []);
        }
      } catch {
        // ignore
      }
    }
    loadMeta();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAreas() {
      setAreasLoading(true);
      try {
        const params = new URLSearchParams({ withSchools: "1" });
        if (value.district) params.set("district", value.district);
        const res = await fetch(`/api/areas?${params}`, { cache: "no-store" });
        const json = await res.json();
        if (!cancelled && res.ok) setAreas(json.areas ?? []);
      } catch {
        if (!cancelled) setAreas([]);
      } finally {
        if (!cancelled) setAreasLoading(false);
      }
    }
    loadAreas();
    return () => {
      cancelled = true;
    };
  }, [value.district]);

  const loadInstitutions = useCallback(async () => {
    if (!needsInstitution || !value.institutionType || !value.areaId) {
      setInstitutions([]);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const params = new URLSearchParams({
        type: value.institutionType,
        areaId: value.areaId,
        limit: "2000",
      });
      if (value.schoolQ.trim()) params.set("q", value.schoolQ.trim());
      const res = await fetch(`/api/schools?${params}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load");
      setInstitutions(json.schools ?? []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load");
      setInstitutions([]);
    } finally {
      setLoading(false);
    }
  }, [
    needsInstitution,
    value.institutionType,
    value.areaId,
    value.schoolQ,
  ]);

  useEffect(() => {
    void loadInstitutions();
  }, [loadInstitutions]);

  const areasForAdd = useMemo(() => {
    if (!value.district) return areas;
    return areas.filter(
      (a) => a.district.toLowerCase() === value.district.toLowerCase(),
    );
  }, [areas, value.district]);

  function patch(partial: Partial<InstitutionFilterValue>) {
    onChange({ ...value, ...partial });
  }

  function setDistrict(district: string) {
    onChange({
      ...value,
      district,
      areaId: "",
      schoolId: "",
      schoolQ: "",
    });
    setSearchInput("");
    setShowAdd(false);
  }

  function setAreaId(areaId: string) {
    onChange({
      ...value,
      areaId,
      schoolId: "",
      schoolQ: "",
      // Default to School once an area is chosen (form + filters).
      institutionType: value.institutionType || "SCHOOL",
    });
    setSearchInput("");
  }

  function setType(institutionType: InstitutionTypeValue | "") {
    onChange({
      ...value,
      institutionType,
      schoolId: "",
      grade: "",
      schoolQ: "",
    });
    setSearchInput("");
    setShowAdd(false);
    setToast("");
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
          areaId: addAreaId || value.areaId,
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
  const typeLabel =
    value.institutionType === "SCHOOL"
      ? "School"
      : value.institutionType === "COLLEGE"
        ? "College"
        : value.institutionType === "UNIVERSITY"
          ? "University"
          : value.institutionType === "INSTITUTE"
            ? "Institute"
            : "Institution";

  return (
    <div className="contents">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="label-text">City</span>
        <input
          className="input bg-sand/50"
          value={LISTING_CITY}
          disabled
          readOnly
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="label-text">District</span>
        <select
          className="input"
          value={value.district}
          disabled={disabled}
          onChange={(e) => setDistrict(e.target.value)}
        >
          <option value="">{anyLabel ? "All districts" : "Select district"}</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="label-text">Area</span>
        <select
          className="input"
          value={value.areaId}
          disabled={disabled || areasLoading || (!value.district && mode === "form")}
          onChange={(e) => setAreaId(e.target.value)}
        >
          <option value="">
            {areasLoading
              ? "Loading areas…"
              : !value.district && mode === "form"
                ? "Select district first"
                : anyLabel
                  ? "All areas"
                  : "Select area"}
          </option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        {errors?.areaId && (
          <span className="error-text">{errors.areaId}</span>
        )}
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
        <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-2">
          {!areaReady ? (
            <p className="rounded-lg bg-sand/50 px-3 py-2 text-sm text-ink-muted">
              Select an area to see its schools.
            </p>
          ) : (
            <>
              {institutions.length > 12 && (
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="label-text">Search in this area</span>
                  <input
                    className="input"
                    value={searchInput}
                    disabled={disabled}
                    placeholder="School name or code…"
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                </label>
              )}

              <label className="flex flex-col gap-1.5 text-sm">
                <span className="label-text">{typeLabel}</span>
                <select
                  className="input"
                  value={value.schoolId}
                  disabled={disabled || loading}
                  onChange={(e) => patch({ schoolId: e.target.value })}
                >
                  <option value="">
                    {loading
                      ? "Loading schools…"
                      : anyLabel
                        ? "All schools"
                        : `Select ${typeLabel.toLowerCase()}`}
                  </option>
                  {institutions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {schoolDisplayName(s.name)}
                    </option>
                  ))}
                </select>
                {(errors?.schoolId || loadError) && (
                  <span className="error-text">
                    {errors?.schoolId || loadError}
                  </span>
                )}
                {!loading && institutions.length === 0 && (
                  <span className="text-xs text-ink-muted">
                    No schools found in this area yet.
                  </span>
                )}
              </label>

              {selectedSchool?.externalCode ? (
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="label-text">School code</span>
                  <input
                    className="input bg-sand/50 font-mono tracking-wide"
                    value={selectedSchool.externalCode}
                    readOnly
                    disabled
                  />
                </label>
              ) : null}
            </>
          )}

          {mode === "form" && showAddInstitution && areaReady && (
            <div className="rounded-xl border border-border/70 bg-sand/40 px-3 py-2.5">
              {!showAdd ? (
                <button
                  type="button"
                  className="text-sm font-semibold text-wall underline-offset-2 hover:underline"
                  onClick={() => {
                    setShowAdd(true);
                    setAddAreaId(value.areaId);
                  }}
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
                    {(areasForAdd.length ? areasForAdd : areas).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    placeholder="Full school name"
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
            onChange={(e) => patch({ grade: e.target.value })}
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
