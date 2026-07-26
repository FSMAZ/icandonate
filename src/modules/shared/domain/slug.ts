export function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

export function uniqueSlug(base: string, suffix?: string) {
  const s = slugify(base) || "case";
  const tail = suffix || Math.random().toString(36).slice(2, 8);
  return `${s}-${tail}`;
}
