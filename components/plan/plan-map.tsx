"use client";

import "leaflet/dist/leaflet.css";

import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { Place } from "@/lib/plan/types";

const KERALA_FALLBACK: [number, number] = [10.4, 76.3];

function pinIcon(index: number, isStart: boolean) {
  const bg = isStart ? "#2D3E50" : "#FF6B35";
  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;">
      <div style="display:flex;height:26px;width:26px;align-items:center;justify-content:center;border-radius:9999px;background:${bg};color:#FFFFFF;font:700 12px var(--font-body, sans-serif);border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.25);">${index}</div>
      <div style="width:0;height:0;margin-top:-2px;border-left:5px solid transparent;border-right:5px solid transparent;border-top:7px solid ${bg};"></div>
    </div>
  `;
  return L.divIcon({
    html,
    className: "route-pin-icon",
    iconSize: [26, 36],
    iconAnchor: [13, 36],
    popupAnchor: [0, -32],
  });
}

function FitToPlaces({ places }: { places: Place[] }) {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    if (places.length === 0) return;
    if (places.length === 1) {
      map.setView([places[0].lat, places[0].lng], 10, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(places.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds, { padding: [48, 48], animate: true, maxZoom: 11 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, places.map((p) => p.id).join("-")]);
  return null;
}

interface PlanMapProps {
  /** Places in route order — the first is drawn as the start pin. */
  places: Place[];
}

/** Map for /plan/cart — ordered pins plus a straight line between
 *  consecutive stops. The line is an ESTIMATE of the route shape, not a
 *  real road geometry (Phase 1 has no routing-service integration here),
 *  so it is drawn as a plain line rather than following actual roads. */
export default function PlanMap({ places }: PlanMapProps) {
  const initialCenter: [number, number] = places[0]
    ? [places[0].lat, places[0].lng]
    : KERALA_FALLBACK;

  return (
    <div className="h-full w-full overflow-hidden rounded-[20px] border border-navy/10">
      <MapContainer
        center={initialCenter}
        zoom={places.length > 0 ? 9 : 7}
        minZoom={6}
        className="h-full w-full bg-[#e8e6df]"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        {places.length >= 2 && (
          <Polyline
            positions={places.map((p) => [p.lat, p.lng])}
            pathOptions={{ color: "#2D3E50", weight: 3, opacity: 0.6, dashArray: "6 6" }}
          />
        )}

        {places.map((place, index) => (
          <Marker key={place.id} position={[place.lat, place.lng]} icon={pinIcon(index + 1, index === 0)}>
            <Tooltip direction="top" offset={[0, -32]}>
              {place.name}
            </Tooltip>
          </Marker>
        ))}

        <FitToPlaces places={places} />
      </MapContainer>
    </div>
  );
}
