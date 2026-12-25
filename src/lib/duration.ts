export function formatSecondsToClock(totalSec?: number | null): string | null {
  if (typeof totalSec !== "number" || !Number.isFinite(totalSec) || totalSec <= 0) {
    return null;
  }
  const s = Math.round(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function resolveEpisodeDurationLabel(ep: {
  durationSec?: number | null;
  duration?: string | number | null;
}): string {
  if (typeof ep.duration === "string") {
    const trimmed = ep.duration.trim();
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(trimmed)) return trimmed;
    const secMatch = trimmed.match(/^(\d+)\s*s$/i);
    if (secMatch) return formatSecondsToClock(Number(secMatch[1])) || trimmed;
    const minMatch = trimmed.match(/^(\d+)\s*min$/i);
    if (minMatch) return formatSecondsToClock(Number(minMatch[1]) * 60) || trimmed;
    if (trimmed) return trimmed;
  }

  if (typeof ep.duration === "number") {
    const formatted = formatSecondsToClock(ep.duration);
    if (formatted) return formatted;
  }

  const fromSec = formatSecondsToClock(ep.durationSec);
  if (fromSec) return fromSec;

  return "—";
}