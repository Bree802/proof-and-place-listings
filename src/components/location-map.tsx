import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoPoint } from "@/lib/location-search";

const NAIROBI: GeoPoint = { lat: -1.2921, lng: 36.8219 };

export default function LocationMap({ center, radiusKm, onPick }: {
  center: GeoPoint | null;
  radiusKm: number;
  onPick: (point: GeoPoint) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, { center: [NAIROBI.lat, NAIROBI.lng], zoom: 12 });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) => onPickRef.current({ lat: event.latlng.lat, lng: event.latlng.lng }));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerRef.current?.remove();
    circleRef.current?.remove();
    markerRef.current = null;
    circleRef.current = null;
    if (!center) return;
    const position: L.LatLngExpression = [center.lat, center.lng];
    const marker = L.marker(position, {
      draggable: true,
      icon: L.divIcon({ className: "location-pin-shell", html: '<span class="location-pin"></span>', iconSize: [30, 38], iconAnchor: [15, 36] }),
    }).addTo(map);
    marker.on("dragend", () => {
      const point = marker.getLatLng();
      onPickRef.current({ lat: point.lat, lng: point.lng });
    });
    const circle = L.circle(position, { radius: radiusKm * 1000, className: "search-radius", interactive: false }).addTo(map);
    markerRef.current = marker;
    circleRef.current = circle;
    map.flyTo(position, Math.max(map.getZoom(), 13), { duration: 0.4 });
  }, [center, radiusKm]);

  return <div ref={containerRef} className="h-64 w-full rounded-md border" aria-label="Search area map. Tap to drop a pin." />;
}
