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

export type OwnershipValue = "GOVERNMENT" | "PRIVATE";

export type InstitutionFilterValue = {
  /** Town / zone: Korangi, Landhi, Gulshan… (not East/West admin districts) */
  town: string;
  areaId: string;
  institutionType: InstitutionTypeValue | "";
  /** Government / Private — used when type is COLLEGE */
  ownership: OwnershipValue | "";
  schoolId: string;
  grade: string;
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
  const [towns, setTowns] = useState<string[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [areasLoading, setAreasLoading] = useState(false);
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
    Boolean(value.institutionType) && value.institutionType !== "OTHER";
  const areaReady = Boolean(value.areaId);
  const selectedSchool = useMemo(
    () => institutions.find((s) => s.id === value.schoolId) ?? null,
    [institutions, value.schoolId],
  );

  const isCollege = value.institutionType === "COLLEGE";
  const isUniversity = value.institutionType === "UNIVERSITY";
  const ownershipReady = !isCollege || Boolean(value.ownership);
  // Universities: city-wide. Colleges: town + gov/private (not fine school localities).
  // Schools/institutes: area-scoped.
  const placeReady = isUniversity
    ? true
    : isCollege
      ? Boolean(value.town) && (mode === "filter" || ownershipReady)
      : areaReady;

  useEffect(() => {
    let cancelled = false;
    async function loadMeta() {
      try {
        const params = new URLSearchParams({ withSchools: "1" });
        if (value.institutionType === "COLLEGE") {
          params.set("type", "COLLEGE");
          if (value.ownership) params.set("ownership", value.ownership);
        } else if (
          value.institutionType &&
          value.institutionType !== "OTHER"
        ) {
          params.set("type", value.institutionType);
        }
        const res = await fetch(`/api/areas?${params}`, { cache: "no-store" });
        const json = await res.json();
        if (!cancelled && res.ok) {
          setTowns(json.towns ?? []);
        }
      } catch {
        // ignore
      }
    }
    loadMeta();
    return () => {
      cancelled = true;
    };
  }, [value.institutionType, value.ownership]);

  useEffect(() => {
    let cancelled = false;
    async function loadAreas() {
      setAreasLoading(true);
      try {
        const params = new URLSearchParams({ withSchools: "1" });
        if (value.town) params.set("town", value.town);
        if (value.institutionType === "COLLEGE") {
          params.set("type", "COLLEGE");
          if (value.ownership) params.set("ownership", value.ownership);
        } else if (
          value.institutionType &&
          value.institutionType !== "OTHER"
        ) {
          params.set("type", value.institutionType);
        }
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
  }, [value.town, value.institutionType, value.ownership]);

  const loadInstitutions = useCallback(async () => {
    if (!needsInstitution || !value.institutionType) {
      setInstitutions([]);
      return;
    }
    if (isUniversity) {
      // city-wide — no town/area gate
    } else if (isCollege) {
      if (!value.town) {
        setInstitutions([]);
        return;
      }
      if (mode === "form" && !value.ownership) {
        setInstitutions([]);
        return;
      }
    } else if (!value.areaId) {
      setInstitutions([]);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const params = new URLSearchParams({
        type: value.institutionType,
        limit: "2000",
      });
      if (isCollege) {
        // Colleges are mapped to town-level areas; don't require exact locality.
        params.set("town", value.town);
        if (value.ownership) params.set("ownership", value.ownership);
      } else if (!isUniversity && value.areaId) {
        params.set("areaId", value.areaId);
      }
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
    mode,
    needsInstitution,
    isUniversity,
    isCollege,
    value.institutionType,
    value.areaId,
    value.town,
    value.ownership,
  ]);

  useEffect(() => {
    void loadInstitutions();
  }, [loadInstitutions]);

  const areasForAdd = useMemo(() => {
    if (!value.town) return areas;
    return areas.filter(
      (a) => (a.town || "").toLowerCase() === value.town.toLowerCase(),
    );
  }, [areas, value.town]);

  function patch(partial: Partial<InstitutionFilterValue>) {
    onChange({ ...value, ...partial });
  }

  function setTown(town: string) {
    onChange({
      ...value,
      town,
      areaId: "",
      ownership: "",
      schoolId: "",
    });
    setShowAdd(false);
  }

  function setAreaId(areaId: string) {
    onChange({
      ...value,
      areaId,
      ownership: "",
      schoolId: "",
      // Default to School once an area is chosen (form + filters).
      institutionType: value.institutionType || "SCHOOL",
    });
  }

  function setType(institutionType: InstitutionTypeValue | "") {
    onChange({
      ...value,
      institutionType,
      // Town/area lists depend on type (college towns ≠ school localities).
      town: "",
      areaId: "",
      ownership: "",
      schoolId: "",
      grade: "",
    });
    setShowAdd(false);
    setToast("");
  }

  function setOwnership(ownership: OwnershipValue | "") {
    onChange({
      ...value,
      ownership,
      schoolId: "",
    });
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
          ...(value.institutionType === "COLLEGE" && value.ownership
            ? { ownership: value.ownership }
            : {}),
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

      {!isUniversity && (
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label-text">Town</span>
          <select
            className="input"
            value={value.town}
            disabled={disabled || (!value.institutionType && mode === "form")}
            onChange={(e) => setTown(e.target.value)}
          >
            <option value="">
              {!value.institutionType && mode === "form"
                ? "Select type first"
                : anyLabel
                  ? "All towns"
                  : "Select town"}
            </option>
            {towns.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      )}

      {!isCollege && !isUniversity && (
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label-text">Area</span>
          <select
            className="input"
            value={value.areaId}
            disabled={
              disabled || areasLoading || (!value.town && mode === "form")
            }
            onChange={(e) => setAreaId(e.target.value)}
          >
            <option value="">
              {areasLoading
                ? "Loading areas…"
                : !value.town && mode === "form"
                  ? "Select town first"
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
      )}

      {needsInstitution && isCollege && Boolean(value.town) && (
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label-text">College type</span>
          <select
            className="input"
            value={value.ownership}
            disabled={disabled}
            onChange={(e) =>
              setOwnership(e.target.value as OwnershipValue | "")
            }
          >
            <option value="">
              {anyLabel ? "All (gov & private)" : "Select government or private"}
            </option>
            <option value="GOVERNMENT">Government</option>
            <option value="PRIVATE">Private</option>
          </select>
        </label>
      )}

      {needsInstitution && (
        <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-2">
          {!placeReady ? (
            <p className="rounded-lg bg-sand/50 px-3 py-2 text-sm text-ink-muted">
              {isCollege
                ? value.town
                  ? "Select Government or Private to see colleges in this town."
                  : "Select a town to see colleges."
                : "Select an area to see institutions."}
            </p>
          ) : isCollege && !ownershipReady && !anyLabel ? (
            <p className="rounded-lg bg-sand/50 px-3 py-2 text-sm text-ink-muted">
              Select Government or Private to see colleges in this town.
            </p>
          ) : (
            <>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="label-text">{typeLabel}</span>
                <select
                  className="input"
                  value={value.schoolId}
                  disabled={
                    disabled ||
                    loading ||
                    (isCollege && !ownershipReady && !anyLabel)
                  }
                  onChange={(e) => {
                    const id = e.target.value;
                    const picked = institutions.find((s) => s.id === id);
                    patch({
                      schoolId: id,
                      // Keep listing geo in sync with the college campus area.
                      ...(picked?.areaId ? { areaId: picked.areaId } : {}),
                    });
                  }}
                >
                  <option value="">
                    {loading
                      ? `Loading ${typeLabel.toLowerCase()}s…`
                      : anyLabel
                        ? `All ${typeLabel.toLowerCase()}s`
                        : `Select ${typeLabel.toLowerCase()}`}
                  </option>
                  {institutions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {isCollege && s.area?.name
                        ? `${s.name} — ${s.area.name}`
                        : s.name}
                    </option>
                  ))}
                </select>
                {(errors?.schoolId || loadError) && (
                  <span className="error-text">
                    {errors?.schoolId || loadError}
                  </span>
                )}
                {isUniversity && (
                  <span className="text-xs text-ink-muted">
                    HEC recognised universities in Karachi (city-wide list).
                  </span>
                )}
                {isCollege && !loading && institutions.length > 0 && (
                  <span className="text-xs text-ink-muted">
                    Showing colleges in {value.town}
                    {value.ownership
                      ? ` (${value.ownership === "GOVERNMENT" ? "government" : "private"})`
                      : ""}
                    .
                  </span>
                )}
                {!loading &&
                  ownershipReady &&
                  institutions.length === 0 && (
                  <span className="text-xs text-ink-muted">
                    No {typeLabel.toLowerCase()}s found
                    {isCollege
                      ? ` in ${value.town || "this town"} yet`
                      : isUniversity
                        ? " yet"
                        : " in this area yet"}
                    {isCollege && value.ownership
                      ? ` (${value.ownership === "GOVERNMENT" ? "government" : "private"})`
                      : ""}
                    .
                  </span>
                )}
              </label>

              {selectedSchool?.externalCode ? (
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="label-text">
                    {isUniversity
                      ? "University code"
                      : isCollege
                        ? "College code"
                        : "School code"}
                  </span>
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

          {mode === "form" &&
            showAddInstitution &&
            placeReady &&
            ownershipReady &&
            !isUniversity && (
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
