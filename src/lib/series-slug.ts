export function normalizeSeriesSlug(input: string): string {
  return decodeURIComponent(input || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildSeriesHref(seriesTitle: string, episodeId?: string): string {
  const slug = normalizeSeriesSlug(seriesTitle) || "serie";
  const base = `/series/${encodeURIComponent(slug)}`;
  return episodeId ? `${base}?ep=${encodeURIComponent(episodeId)}` : base;
}
