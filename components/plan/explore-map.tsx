"use client";

import "leaflet/dist/leaflet.css";

import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { THEME_VISUALS } from "@/lib/plan/images";
import type { Place } from "@/lib/plan/types";

const KERALA_FALLBACK: [number, number] = [10.4, 76.3];

function themeMarkerIcon(place: Place, inCart: boolean) {
  const color = THEME_VISUALS[place.themes[0]].hex;
  const html = `
    <div style="display:flex;height:22px;width:22px;align-items:center;justify-content:center;border-radius:9999px;background:${color};border:2px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.3);${inCart ? "outline:2px solid #A8D5C5;" : ""}"></div>
  `;
  return L.divIcon({ html, className: "explore-pin-icon", iconSize: [22, 22], iconAnchor: [11, 11] });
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

interface ExploreMapProps {
  places: Place[];
  cartIds: string[];
  onAdd: (placeId: string) => void;
}

/** Map for /plan/explore's "Map" toggle — unordered, theme-coloured
 *  markers with a popup offering "Add to trip", unlike plan-map.tsx's
 *  numbered route pins used on /plan/cart. */
export default function ExploreMap({ places, cartIds, onAdd }: ExploreMapProps) {
  const initialCenter: [number, number] = places[0] ? [places[0].lat, places[0].lng] : KERALA_FALLBACK;

  return (
    <div className="h-full w-full overflow-hidden rounded-2xl border border-navy/10">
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

        {places.map((place) => {
          const inCart = cartIds.includes(place.id);
          return (
            <Marker key={place.id} position={[place.lat, place.lng]} icon={themeMarkerIcon(place, inCart)}>
              <Popup>
                <div className="flex flex-col gap-2 font-body">
                  <span className="text-sm font-semibold text-navy">{place.name}</span>
                  {inCart ? (
                    <span className="text-xs font-medium text-navy/60">Already in your trip</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAdd(place.id)}
                      className="rounded-full bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy/90"
                    >
                      Add to trip
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

        <FitToPlaces places={places} />
      </MapContainer>
    </div>
  );
}
