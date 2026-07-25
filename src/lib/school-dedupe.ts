/**
 * BSEK often registers Boys + Girls as separate codes for one campus.
 * We treat same area + same base name as one school for the UI.
 */

export function stripGenderSuffix(name: string) {
  return name.replace(/\s*\((Boys|Girls)\)\s*$/i, "").trim() || name;
}

/** Stable key: area + cleaned name (gender ignored). */
export function campusDedupeKey(areaId: string, name: string) {
  const base = stripGenderSuffix(name)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `${areaId}|${base}`;
}

type Coded = {
  id: string;
  name: string;
  areaId: string;
  externalCode?: string | null;
};

function rankCode(code: string | null | undefined) {
  const c = (code || "").toUpperCase();
  if (c.startsWith("B")) return 0;
  if (c.startsWith("G")) return 1;
  return 2;
}

/** Prefer Boys code, then lowest code string. */
export function pickPrimaryCampus<T extends Coded>(rows: T[]): T {
  return [...rows].sort((a, b) => {
    const ra = rankCode(a.externalCode);
    const rb = rankCode(b.externalCode);
    if (ra !== rb) return ra - rb;
    return (a.externalCode || "").localeCompare(b.externalCode || "");
  })[0];
}

/** One row per campus; display name without (Boys)/(Girls). */
export function dedupeCampusSchools<T extends Coded>(schools: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const s of schools) {
    const key = campusDedupeKey(s.areaId, s.name);
    const list = groups.get(key);
    if (list) list.push(s);
    else groups.set(key, [s]);
  }

  const out: T[] = [];
  for (const list of Array.from(groups.values())) {
    const primary = pickPrimaryCampus(list);
    out.push({
      ...primary,
      name: stripGenderSuffix(primary.name),
    });
  }

  return out.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}
