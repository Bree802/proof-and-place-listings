export const ALERT_STORAGE_KEY = "keja-direct:area-alerts:v1";
export type AreaWatch = { area: string; since: string };
export type AlertPreferences = { enabled: boolean; areas: AreaWatch[]; readIds: string[] };
export type AlertListing = { id: string; area: string | null; type: string; created_at: string };
export const emptyPreferences = (): AlertPreferences => ({ enabled: false, areas: [], readIds: [] });

export const normalizeArea = (area: string) => area.trim().replace(/\s+/g, " ").toLowerCase();

export function matchesWatch(listing: AlertListing, preferences: AlertPreferences): boolean {
  return preferences.enabled && listing.type === "house" && preferences.areas.some(
    (watch) => normalizeArea(listing.area ?? "") === watch.area && Date.parse(listing.created_at) > Date.parse(watch.since),
  );
}

export function parsePreferences(raw: string | null): AlertPreferences {
  if (!raw) return emptyPreferences();
  try {
    const value = JSON.parse(raw);
    if (typeof value?.enabled !== "boolean" || !Array.isArray(value.areas) || !Array.isArray(value.readIds)) return emptyPreferences();
    const areas: AreaWatch[] = [];
    for (const item of value.areas) {
      if (typeof item?.area !== "string" || typeof item?.since !== "string" || !Number.isFinite(Date.parse(item.since))) continue;
      const area = normalizeArea(item.area);
      if (area && area.length <= 120 && !areas.some((watch) => watch.area === area)) areas.push({ area, since: item.since });
    }
    return { enabled: value.enabled, areas, readIds: value.readIds.filter((id: unknown): id is string => typeof id === "string") };
  } catch { return emptyPreferences(); }
}