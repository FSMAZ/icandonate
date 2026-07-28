/**
 * Same-area school cleanup:
 * - BSEK Boys/Girls dual codes
 * - Near-duplicate names (typos, word order, trailing locality)
 * Real brand branches in different areas stay separate.
 */

import { similarity } from "@/lib/school-match";

export function stripGenderSuffix(name: string) {
  return name.replace(/\s*\((Boys|Girls)\)\s*$/i, "").trim() || name;
}

const STOP = new Set([
  "school",
  "schools",
  "campus",
  "college",
  "academy",
  "public",
  "high",
  "secondary",
  "primary",
  "the",
  "model",
  "grammar",
  "english",
  "boys",
  "girls",
  "secodnary",
  "of",
  "and",
  "for",
  "ul",
  "al",
  "e",
]);

/** Extra tokens that usually mean the same campus, not a different school. */
const LOCALITY = new Set([
  "malir",
  "korangi",
  "landhi",
  "karachi",
  "town",
  "colony",
  "area",
  "phase",
  "block",
  "sector",
  "cantt",
  "city",
  "road",
  "surjani",
  "orangi",
  "clifton",
  "nazimabad",
  "gulshan",
  "jauhar",
  "pechs",
  "zaman",
  "iqbal",
  "hadeed",
  "baldia",
  "liaquatabad",
  "keamari",
  "lyari",
  "saddar",
  "north",
  "new",
  "no",
  "number",
]);

function softTokens(name: string): string[] {
  return stripGenderSuffix(name)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter((t) => t && !STOP.has(t))
    .sort();
}

function softKey(name: string) {
  return softTokens(name).join(" ");
}

/** True when two names in the same area are the same campus. */
export function isSameCampusName(a: string, b: string): boolean {
  const ka = softKey(a);
  const kb = softKey(b);
  if (!ka || !kb) return false;
  if (ka === kb) return true;

  const ta = softTokens(a);
  const tb = softTokens(b);
  if (!ta.length || !tb.length) return false;

  const setA = new Set(ta);
  const setB = new Set(tb);
  const [smallArr, largeSet, largeArr] =
    ta.length <= tb.length ? [ta, setB, tb] : [tb, setA, ta];
  const contained = smallArr.every((t) => largeSet.has(t));
  if (contained) {
    if (smallArr.length >= 2) return true;
    // "NEXT" vs "NEXT MALIR" - only if extras look like locality labels
    if (smallArr.length === 1) {
      const extras = largeArr.filter((t) => !smallArr.includes(t));
      if (
        extras.length > 0 &&
        extras.length <= 2 &&
        extras.every((t) => LOCALITY.has(t))
      ) {
        return true;
      }
    }
  }

  let inter = 0;
  setA.forEach((t) => {
    if (setB.has(t)) inter += 1;
  });
  const union = setA.size + setB.size - inter;
  const jaccard = union === 0 ? 0 : inter / union;
  if (jaccard >= 0.8 && inter >= 2) return true;

  // Typos: JINNAH / JUNNAH
  return similarity(a, b) >= 0.9;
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

/** Prefer shorter clean name, then Boys code, then lowest code. */
export function pickPrimaryCampus<T extends Coded>(rows: T[]): T {
  return [...rows].sort((a, b) => {
    const na = stripGenderSuffix(a.name).length;
    const nb = stripGenderSuffix(b.name).length;
    if (na !== nb) return na - nb;
    const ra = rankCode(a.externalCode);
    const rb = rankCode(b.externalCode);
    if (ra !== rb) return ra - rb;
    return (a.externalCode || "").localeCompare(b.externalCode || "");
  })[0];
}

/** Legacy exact key (gender-stripped). */
export function campusDedupeKey(areaId: string, name: string) {
  const base = stripGenderSuffix(name)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `${areaId}|${base}`;
}

/**
 * One row per campus per area.
 * Exact matches + fuzzy near-duplicates (typo / word-order / locality suffix).
 */
export function dedupeCampusSchools<T extends Coded>(schools: T[]): T[] {
  const byArea = new Map<string, T[]>();
  for (const s of schools) {
    const list = byArea.get(s.areaId);
    if (list) list.push(s);
    else byArea.set(s.areaId, [s]);
  }

  const out: T[] = [];

  for (const areaSchools of Array.from(byArea.values())) {
    const parent = areaSchools.map((_, i) => i);
    const find = (i: number): number => {
      if (parent[i] !== i) parent[i] = find(parent[i]);
      return parent[i];
    };
    const unite = (i: number, j: number) => {
      const a = find(i);
      const b = find(j);
      if (a !== b) parent[a] = b;
    };

    for (let i = 0; i < areaSchools.length; i++) {
      for (let j = i + 1; j < areaSchools.length; j++) {
        if (isSameCampusName(areaSchools[i].name, areaSchools[j].name)) {
          unite(i, j);
        }
      }
    }

    const clusters = new Map<number, T[]>();
    for (let i = 0; i < areaSchools.length; i++) {
      const root = find(i);
      const list = clusters.get(root);
      if (list) list.push(areaSchools[i]);
      else clusters.set(root, [areaSchools[i]]);
    }

    for (const list of Array.from(clusters.values())) {
      const primary = pickPrimaryCampus(list);
      out.push({
        ...primary,
        name: stripGenderSuffix(primary.name),
      });
    }
  }

  return out.sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

/**
 * City-wide name collapse for universities (and similar brands).
 * Same uni often exists once from HEC seed and again per brand campus.
 */
export function universityNameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(
      /\b(the|university|universities|of|and|for|&|campus|karachi)\b/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
}

export function dedupeInstitutionsByName<
  T extends { id: string; name: string; externalCode?: string | null },
>(rows: T[]): T[] {
  if (rows.length <= 1) return rows;

  const parent = rows.map((_, i) => i);
  const find = (i: number): number => {
    if (parent[i] !== i) parent[i] = find(parent[i]);
    return parent[i];
  };
  const unite = (i: number, j: number) => {
    const a = find(i);
    const b = find(j);
    if (a !== b) parent[a] = b;
  };

  const keys = rows.map((r) => universityNameKey(r.name));
  const exact = new Map<string, number>();
  for (let i = 0; i < rows.length; i++) {
    const key = keys[i];
    if (!key) continue;
    const prev = exact.get(key);
    if (prev !== undefined) unite(i, prev);
    else exact.set(key, i);
  }

  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (find(i) === find(j)) continue;
      const ki = keys[i];
      const kj = keys[j];
      if (ki && kj && ki === kj) {
        unite(i, j);
        continue;
      }
      // Near-identical labels (abbr / punctuation), not different campuses.
      if (similarity(rows[i].name, rows[j].name) >= 0.93) {
        unite(i, j);
      }
    }
  }

  const clusters = new Map<number, T[]>();
  for (let i = 0; i < rows.length; i++) {
    const root = find(i);
    const list = clusters.get(root);
    if (list) list.push(rows[i]);
    else clusters.set(root, [rows[i]]);
  }

  const out: T[] = [];
  for (const list of Array.from(clusters.values())) {
    out.push(pickPrimaryCampus(list));
  }

  return out.sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}
