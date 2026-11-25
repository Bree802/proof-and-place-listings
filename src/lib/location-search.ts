export const DEFAULT_SEARCH_RADIUS_KM = 10;
export const SEARCH_RADIUS_OPTIONS_KM = [1, 5, 10, 25, 50] as const;

export type GeoPoint = { lat: number; lng: number };
export type ActiveLocationSearch = { center: GeoPoint; label: string; radiusKm: number };
export type SearchableListing = { latitude: number; longitude: number };
export type NearbyListing<T> = { listing: T; distanceKm: number };

export function isGeoPoint(point: GeoPoint): boolean {
  return Number.isFinite(point.lat) && Number.isFinite(point.lng)
    && point.lat >= -90 && point.lat <= 90 && point.lng >= -180 && point.lng <= 180;
}

/** Great-circle distance using the haversine formula. */
export function distanceKm(from: GeoPoint, to: GeoPoint): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(to.lat - from.lat);
  const dLng = radians(to.lng - from.lng);
  const fromLat = radians(from.lat);
  const toLat = radians(to.lat);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(fromLat) * Math.cos(toLat) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function nearbyListings<T extends SearchableListing>(
  listings: T[],
  center: GeoPoint,
  radiusKm: number = DEFAULT_SEARCH_RADIUS_KM,
): NearbyListing<T>[] {
  if (!isGeoPoint(center) || !Number.isFinite(radiusKm) || radiusKm <= 0) return [];
  return listings
    .map((listing) => ({
      listing,
      distanceKm: distanceKm(center, { lat: listing.latitude, lng: listing.longitude }),
    }))
    .filter((result) => result.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function formatDistance(distance: number): string {
  return distance < 1 ? `${Math.round(distance * 1000)} m away` : `${distance.toFixed(1)} km away`;
}
