"use client";

import { useEffect, useRef, useState } from "react";
import type { CircleMarker, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";

import type { Point } from "../lib/tracking-session";

export type MapPerson = { point: Point | null; label: string; color: string };

/** Live two-person map. Markers move in place so the viewer's zoom is preserved. */
export function TrackingMap({ people }: { people: MapPerson[] }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef(new Map<string, CircleMarker>());
  const [library, setLibrary] = useState<typeof import("leaflet") | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let disposed = false;
    const placed = markers.current;
    import("leaflet").then(L => {
      if (disposed || !container.current) return;
      map.current = L.map(container.current, { scrollWheelZoom: false }).setView([16, 106], 5);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).on("tileerror", () => { if (!disposed) setError("Không tải được nền bản đồ. Vị trí vẫn được cập nhật."); })
        .addTo(map.current);
      setLibrary(L);
    }).catch(() => { if (!disposed) setError("Không khởi tạo được bản đồ."); });
    return () => {
      disposed = true;
      map.current?.remove();
      map.current = null;
      placed.clear();
    };
  }, []);

  useEffect(() => {
    const current = map.current;
    if (!library || !current) return;
    let added = false;
    for (const { point, label, color } of people) {
      const marker = markers.current.get(label);
      if (!point) {
        marker?.remove();
        markers.current.delete(label);
      } else if (marker) marker.setLatLng([point.latitude, point.longitude]);
      else {
        added = true;
        markers.current.set(label, library.circleMarker([point.latitude, point.longitude], { radius: 9, color, fillOpacity: 0.85 })
          .addTo(current).bindTooltip(label, { permanent: true }));
      }
    }
    // Reframe only when someone first appears, never on each GPS update.
    const bounds = [...markers.current.values()].map(marker => marker.getLatLng());
    if (added && bounds.length) current.fitBounds(library.latLngBounds(bounds), { padding: [40, 40], maxZoom: 16 });
  }, [library, people]);

  return (
    <div className="space-y-2">
      {error && <p role="status" className="text-sm">{error}</p>}
      <div ref={container} aria-label="Bản đồ vị trí trực tiếp" className="relative z-0 h-72 w-full rounded-lg bg-muted text-black" />
    </div>
  );
}
