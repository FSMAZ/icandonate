"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  INSTITUTION_TYPES,
  LISTING_CITY,
  SCHOOL_BOARDS,
  SCHOOL_GRADES,
  type InstitutionTypeValue,
} from "@/lib/config";
import { SearchableSelect } from "@/components/SearchableSelect";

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
  /** Kept for API compatibility; UI no longer filters by ownership */
  ownership: OwnershipValue | "";
  schoolId: string;
  /** Display name of the selected institution, when one is picked. */
  schoolName?: string;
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

function institutionNoun(
  type: InstitutionTypeValue | "",
  plural = false,
): string {
  switch (type) {
    case "COLLEGE":
      return plural ? "colleges" : "college";
    case "UNIVERSITY":
      return plural ? "universities" : "university";
    case "INSTITUTE":
      return plural ? "institutes" : "institute";
    case "SCHOOL":
      return plural ? "schools" : "school";
    default:
      return plural ? "institutions" : "institution";
  }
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
  const isCollege = value.institutionType === "COLLEGE";
  const isUniversity = value.institutionType === "UNIVERSITY";
  const needsInstitution =
    Boolean(value.institutionType) && value.institutionType !== "OTHER";
  const areaReady = Boolean(value.areaId);

  // Universities: city-wide. Colleges: town (campus optional). Schools: area.
  const placeReady = isUniversity
    ? true
    : isCollege
      ? Boolean(value.town)
      : areaReady;

  const typeLabel = useMemo(() => {
    const n = institutionNoun(value.institutionType, false);
    return n.charAt(0).toUpperCase() + n.slice(1);
  }, [value.institutionType]);

  const typeLabelPlural = institutionNoun(value.institutionType, true);

  useEffect(() => {
    let cancelled = false;
    async function loadMeta() {
      try {
        const params = new URLSearchParams({ withSchools: "1" });
        if (value.institutionType === "COLLEGE") {
          params.set("type", "COLLEGE");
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
    void loadMeta();
    return () => {
      cancelled = true;
    };
  }, [value.institutionType]);

  useEffect(() => {
    let cancelled = false;
    async function loadAreas() {
      setAreasLoading(true);
      try {
        const params = new URLSearchParams({ withSchools: "1" });
        if (value.town) params.set("town", value.town);
        // College campus list: only areas that actually have colleges
        if (value.institutionType === "COLLEGE") {
          params.set("type", "COLLEGE");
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
    void loadAreas();
    return () => {
      cancelled = true;
    };
  }, [value.town, value.institutionType]);

  // Drop stale school-locality area ids when browsing colleges
  // (e.g. "Landhi No. 6" has schools but colleges live on town campus "Landhi").
  useEffect(() => {
    if (!isCollege || !value.areaId || areasLoading) return;
    if (areas.length === 0) return;
    if (!areas.some((a) => a.id === value.areaId)) {
      onChange({ ...value, areaId: "", schoolId: "", schoolName: "" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only reconcile stale campus
  }, [isCollege, areas, areasLoading, value.areaId]);

  const loadInstitutions = useCallback(async () => {
    if (!needsInstitution || !value.institutionType) {
      setInstitutions([]);
      return;
    }
    if (isUniversity) {
      // city-wide
    } else if (isCollege) {
      if (!value.town) {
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
        // Town-wide college list. Optional campus area narrows results.
        params.set("town", value.town);
        if (value.areaId) params.set("areaId", value.areaId);
      } else if (!isUniversity && value.areaId) {
        params.set("areaId", value.areaId);
      }
      const res = await fetch(`/api/schools?${params}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load");
      let list: InstitutionOption[] = json.schools ?? [];

      // Extra client-side guard if API returns near-duplicates.
      if (isUniversity && list.length > 1) {
        const seen = new Set<string>();
        list = list.filter((row) => {
          const key = row.name
            .toLowerCase()
            .replace(/\([^)]*\)/g, " ")
            .replace(/[^a-z0-9\s]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      }

      // If a campus filter returned nothing, fall back to whole town for colleges.
      if (isCollege && value.areaId && list.length === 0) {
        const fallback = new URLSearchParams({
          type: "COLLEGE",
          town: value.town,
          limit: "2000",
        });
        const res2 = await fetch(`/api/schools?${fallback}`, {
          cache: "no-store",
        });
        const json2 = await res2.json();
        if (res2.ok) list = json2.schools ?? [];
      }

      setInstitutions(list);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load");
      setInstitutions([]);
    } finally {
      setLoading(false);
    }
  }, [
    needsInstitution,
    isUniversity,
    isCollege,
    value.institutionType,
    value.areaId,
    value.town,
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
      ownership: isCollege ? value.ownership : "",
      schoolId: "",
      schoolName: "",
    });
    setShowAdd(false);
  }

  function setAreaId(areaId: string) {
    onChange({
      ...value,
      areaId,
      schoolId: "",
      schoolName: "",
      // Only default to School for school/institute flows - never for college.
      institutionType:
        value.institutionType ||
        (isCollege ? "COLLEGE" : "SCHOOL"),
      ...(isCollege ? {} : { ownership: "" }),
    });
  }

  function setType(institutionType: InstitutionTypeValue | "") {
    onChange({
      ...value,
      institutionType,
      // Town/area lists depend on type (college campuses ≠ school localities).
      town: "",
      areaId: "",
      ownership: "",
      schoolId: "",
      schoolName: "",
      grade: "",
    });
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
      setToast(
        json.message ??
          "Submitted. It will show in this list after we approve it.",
      );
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

  // Own grid (not `contents`) so town → area → school stay ordered and sync
  // correctly inside parent layouts on mobile + desktop.
  return (
    <div className="col-span-full grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
          <SearchableSelect
            value={value.town}
            disabled={disabled || (!value.institutionType && mode === "form")}
            onChange={setTown}
            placeholder="Search town…"
            emptyLabel={
              !value.institutionType && mode === "form"
                ? "Select type first"
                : anyLabel
                  ? "All towns"
                  : "Select town"
            }
            options={towns.map((t) => ({ value: t, label: t }))}
          />
        </label>
      )}

      {/* Colleges: campus areas that have colleges. Schools/institutes: fine localities. */}
      {isCollege && Boolean(value.town) ? (
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label-text">Campus area</span>
          <SearchableSelect
            value={value.areaId}
            disabled={disabled || areasLoading}
            onChange={setAreaId}
            placeholder="Search campus…"
            emptyLabel={
              areasLoading
                ? "Loading campuses…"
                : anyLabel
                  ? `All campuses in ${value.town}`
                  : "All campuses (optional)"
            }
            options={areas.map((a) => ({ value: a.id, label: a.name }))}
          />
          <span className="text-xs text-ink-muted">
            Shows only campuses with colleges (e.g. Landhi) - not school blocks
            like Landhi No. 6.
          </span>
        </label>
      ) : null}

      {!isCollege && !isUniversity ? (
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label-text">Area</span>
          <SearchableSelect
            value={value.areaId}
            disabled={
              disabled || areasLoading || (!value.town && mode === "form")
            }
            onChange={setAreaId}
            placeholder="Search area…"
            emptyLabel={
              areasLoading
                ? "Loading areas…"
                : !value.town && mode === "form"
                  ? "Select town first"
                  : anyLabel
                    ? "All areas"
                    : "Select area"
            }
            options={areas.map((a) => ({ value: a.id, label: a.name }))}
          />
          {errors?.areaId && (
            <span className="error-text">{errors.areaId}</span>
          )}
        </label>
      ) : null}

      {needsInstitution && (
        <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-2">
          {!placeReady ? (
            <p className="rounded-lg bg-sand/50 px-3 py-2 text-sm text-ink-muted">
              {isCollege
                ? "Select a town to see colleges (Landhi, Korangi, …)."
                : isUniversity
                  ? "Pick a university from the list (search by name)."
                  : "Select an area to see institutions."}
            </p>
          ) : (
            <>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="label-text">{typeLabel}</span>
                <SearchableSelect
                  value={value.schoolId}
                  disabled={disabled || loading}
                  placeholder={`Search ${typeLabel.toLowerCase()}…`}
                  emptyLabel={
                    loading
                      ? `Loading ${typeLabelPlural}…`
                      : anyLabel
                        ? `All ${typeLabelPlural}`
                        : `Select ${typeLabel.toLowerCase()}`
                  }
                  options={institutions.map((s) => ({
                    value: s.id,
                    label:
                      isCollege && s.area?.name
                        ? `${s.name} - ${s.area.name}`
                        : s.name,
                  }))}
                  onChange={(id) => {
                    const picked = institutions.find((s) => s.id === id);
                    patch({
                      schoolId: id,
                      schoolName: picked?.name ?? "",
                      ...(picked?.areaId ? { areaId: picked.areaId } : {}),
                    });
                  }}
                />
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
                    Showing {institutions.length}{" "}
                    {institutions.length === 1 ? "college" : "colleges"} in{" "}
                    {value.town}.
                  </span>
                )}
                {!loading && institutions.length === 0 && (
                  <span className="text-xs text-ink-muted">
                    No {typeLabelPlural} found
                    {isCollege
                      ? ` in ${value.town || "this town"} yet`
                      : isUniversity
                        ? " yet"
                        : " in this area yet"}
                    .
                    {isCollege ? " Try another town." : ""}
                  </span>
                )}
              </label>
            </>
          )}

          {mode === "form" &&
            showAddInstitution &&
            placeReady &&
            !isUniversity && (
              <div className="rounded-xl border border-border/70 bg-sand/40 px-3 py-2.5">
                {toast ? (
                  <p
                    className="mb-2 rounded-lg border border-moss/30 bg-moss/10 px-2.5 py-2 text-sm text-ink"
                    role="status"
                  >
                    {toast}
                  </p>
                ) : null}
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
                      <option value="">
                        {isCollege ? "Campus area" : "Area"}
                      </option>
                      {(areasForAdd.length ? areasForAdd : areas).map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      placeholder={`Full ${typeLabel.toLowerCase()} name`}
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
