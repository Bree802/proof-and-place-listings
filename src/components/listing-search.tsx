import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { LocateFixed, MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { searchLocationNames } from "@/lib/geocode.functions";
import { DEFAULT_SEARCH_RADIUS_KM, SEARCH_RADIUS_OPTIONS_KM, type ActiveLocationSearch, type GeoPoint } from "@/lib/location-search";

const LocationMap = lazy(() => import("@/components/location-map"));
type Place = { name: string; lat: number; lng: number };

export function ListingSearch({ value, onChange }: {
  value: ActiveLocationSearch | null;
  onChange: (search: ActiveLocationSearch | null) => void;
}) {
  const geocode = useServerFn(searchLocationNames);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [busy, setBusy] = useState<"name" | "current" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const radiusKm = value?.radiusKm ?? DEFAULT_SEARCH_RADIUS_KM;

  const choosePlace = (place: Place) => {
    onChange({ center: { lat: place.lat, lng: place.lng }, label: place.name, radiusKm });
    setPlaces([]);
    setMessage(null);
  };

  const searchByName = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    setBusy("name");
    setMessage(null);
    setPlaces([]);
    try {
      const result = await geocode({ data: { query } });
      if (result.error) setMessage(result.error);
      else if (!result.places.length) setMessage("No matching place found. Check the spelling, add the town, or drop a pin on the map.");
      else setPlaces(result.places);
    } catch {
      setMessage("Place-name search could not finish. Try again or drop a pin on the map.");
    } finally {
      setBusy(null);
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setMessage("This browser cannot share your current location. Drop a pin instead.");
      return;
    }
    setBusy("current");
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange({
          center: { lat: position.coords.latitude, lng: position.coords.longitude },
          label: "your current location",
          radiusKm,
        });
        setPlaces([]);
        setBusy(null);
      },
      (error) => {
        setMessage(error.code === error.PERMISSION_DENIED
          ? "Location permission was denied. Allow it in your browser settings, or drop a pin instead."
          : "Your current location could not be found. Turn on location services and try again, or drop a pin.");
        setBusy(null);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const dropPin = (center: GeoPoint) => {
    onChange({ center, label: "your dropped pin", radiusKm });
    setPlaces([]);
    setMessage(null);
  };

  return (
    <section className="mb-5 space-y-3 rounded-lg border bg-card p-3" aria-labelledby="location-search-heading">
      <div>
        <h2 id="location-search-heading" className="flex items-center gap-2 font-semibold"><MapPin className="size-4 text-primary" />Search by location</h2>
        <p className="mt-1 text-sm text-muted-foreground">Enter a place, use your current location, or tap the map to drop a pin.</p>
      </div>
      <form className="flex items-end gap-2" onSubmit={searchByName}>
        <label className="min-w-0 flex-1 text-sm font-medium">Location name
          <input className="field" value={query} onChange={(event) => setQuery(event.target.value)} minLength={2} maxLength={120} required placeholder="Ngara, Nairobi" />
        </label>
        <Button type="submit" size="icon" className="mb-1 shrink-0" disabled={busy !== null} aria-label="Search location name" title="Search location name"><Search className="size-4" /></Button>
      </form>
      <Button type="button" variant="outline" className="w-full" disabled={busy !== null} onClick={useCurrentLocation}>
        <LocateFixed className="size-4" />{busy === "current" ? "Finding your location…" : "Use current location"}
      </Button>
      {busy === "name" && <p className="text-sm text-muted-foreground" role="status">Finding that place…</p>}
      {places.length > 0 && <div className="space-y-2"><p className="text-sm font-medium">Choose a place</p><ul className="space-y-1">{places.map((place) => <li key={`${place.lat},${place.lng}`}>
        <Button type="button" variant="outline" className="h-auto w-full justify-start whitespace-normal py-2 text-left" onClick={() => choosePlace(place)}>{place.name}</Button>
      </li>)}</ul></div>}
      {message && <p className="text-sm text-destructive" role="alert">{message}</p>}
      <ClientOnly fallback={<div className="flex h-64 items-center justify-center rounded-md border bg-muted text-sm text-muted-foreground">Loading map…</div>}>
        <Suspense fallback={<div className="flex h-64 items-center justify-center rounded-md border bg-muted text-sm text-muted-foreground">Loading map…</div>}>
          <LocationMap center={value?.center ?? null} radiusKm={radiusKm} onPick={dropPin} />
        </Suspense>
      </ClientOnly>
      <div className="flex items-end gap-2">
        <label className="flex-1 text-sm font-medium">Search radius
          <select className="field" value={radiusKm} disabled={!value} onChange={(event) => {
            if (value) onChange({ ...value, radiusKm: Number(event.target.value) });
          }}>
            {SEARCH_RADIUS_OPTIONS_KM.map((radius) => <option key={radius} value={radius}>{radius} km</option>)}
          </select>
        </label>
        {value && <Button type="button" variant="ghost" size="icon" className="mb-1" aria-label="Clear location search" title="Clear location search" onClick={() => { onChange(null); setPlaces([]); setMessage(null); }}><X className="size-4" /></Button>}
      </div>
    </section>
  );
}
