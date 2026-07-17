/**
 * Normalize school names for fuzzy duplicate detection.
 */
export function normalizeSchoolName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/gi, " ")
    .replace(
      /\b(school|schools|campus|college|academy|public|high|secondary|primary|the)\b/gi,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
}

/** Dice coefficient on bigrams — 0..1 */
export function similarity(a: string, b: string): number {
  const left = normalizeSchoolName(a);
  const right = normalizeSchoolName(b);
  if (!left || !right) return 0;
  if (left === right) return 1;

  const bigrams = (s: string) => {
    const map = new Map<string, number>();
    for (let i = 0; i < s.length - 1; i++) {
      const g = s.slice(i, i + 2);
      map.set(g, (map.get(g) ?? 0) + 1);
    }
    return map;
  };

  const A = bigrams(left);
  const B = bigrams(right);
  let overlap = 0;
  A.forEach((count, g) => {
    overlap += Math.min(count, B.get(g) ?? 0);
  });
  let totalA = 0;
  let totalB = 0;
  A.forEach((n) => {
    totalA += n;
  });
  B.forEach((n) => {
    totalB += n;
  });
  const total = totalA + totalB;
  return total === 0 ? 0 : (2 * overlap) / total;
}

export function findSimilarSchool<T extends { id: string; name: string }>(
  candidate: string,
  existing: T[],
  threshold = 0.8,
): T | null {
  let best: T | null = null;
  let bestScore = 0;
  for (const row of existing) {
    const score = similarity(candidate, row.name);
    if (score > bestScore) {
      bestScore = score;
      best = row;
    }
  }
  return bestScore >= threshold ? best : null;
}
