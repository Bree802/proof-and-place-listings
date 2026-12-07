import { z } from "zod";

const querySchema = z.object({ query: z.string().trim().min(2).max(120) });

type Place = { name: string; lat: number; lng: number };
type GeocodeResponse = { places: Place[]; error: string | null };

export async function searchLocationNames(input: { query: string }): Promise<GeocodeResponse> {
  const data = querySchema.parse(input);
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", data.query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("countrycodes", "ke");
  url.searchParams.set("limit", "5");
  url.searchParams.set("accept-language", "en");
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Location provider unavailable");
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) throw new Error("Unexpected location response");
    const places: Place[] = [];
    for (const item of payload as Array<{ display_name?: unknown; lat?: unknown; lon?: unknown }>) {
      if (typeof item.display_name !== "string" || typeof item.lat !== "string" || typeof item.lon !== "string") continue;
      const lat = Number(item.lat);
      const lng = Number(item.lon);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
      places.push({ name: item.display_name.slice(0, 250), lat, lng });
    }
    return { places, error: null };
  } catch {
    return { places: [], error: "Place-name search is temporarily unavailable. Try again or drop a pin on the map." };
  }
}
