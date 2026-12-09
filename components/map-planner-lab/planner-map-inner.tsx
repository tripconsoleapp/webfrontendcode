"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { KERALA_BOUNDS, KERALA_CENTER } from "@/lib/geocoding";
import { RouteLeg } from "@/lib/routing";
import { PlannerStop } from "./types";

/** Navy "S" flag — distinct from numbered destination pins, per the
 *  brief's "Display the starting point with a distinct START marker,
 *  separate from numbered destination pins." Phase 2: a soft white ring
 *  added so it reads clearly against both light and dark tile areas. */
function createStartIcon() {
  const html = `
    <div class="route-pin-wrap">
      <div class="route-pin-circle" style="background:#2D3E50;color:#FFFFFF;width:34px;height:34px;font-size:14px;box-shadow:0 0 0 3px rgba(255,255,255,0.9), 0 3px 10px rgba(0,0,0,0.35);">S</div>
      <div class="route-pin-point" style="border-top-color:#2D3E50"></div>
    </div>`;
  return L.divIcon({ html, className: "route-pin-icon", iconSize: [34, 46], iconAnchor: [17, 46], popupAnchor: [0, -42] });
}

function createStopIcon(number: number, highlighted: boolean) {
  const size = highlighted ? 34 : 28;
  const ring = highlighted ? "box-shadow:0 0 0 3px rgba(168,213,197,0.95), 0 3px 10px rgba(0,0,0,0.3);" : "box-shadow:0 3px 10px rgba(0,0,0,0.25);";
  const html = `
    <div class="route-pin-wrap">
      <div class="route-pin-circle" style="background:#FF6B35;color:#FFFFFF;width:${size}px;height:${size}px;${ring}">${number}</div>
      <div class="route-pin-point" style="border-top-color:#FF6B35"></div>
    </div>`;
  return L.divIcon({ html, className: "route-pin-icon", iconSize: [size + 6, size + 18], iconAnchor: [(size + 6) / 2, size + 18], popupAnchor: [0, -36] });
}

function createPendingIcon() {
  const html = `
    <div class="route-pin-wrap">
      <div class="route-pin-circle" style="background:#FFFFFF;color:#2D3E50;border:2px solid #FF6B35;width:26px;height:26px;">?</div>
      <div class="route-pin-point" style="border-top-color:#FF6B35"></div>
    </div>`;
  return L.divIcon({ html, className: "route-pin-icon", iconSize: [26, 38], iconAnchor: [13, 38], popupAnchor: [0, -34] });
}

/** A small, static "!" marker at the midpoint of a leg with no road
 *  route — Phase 2: never a line (drawing one, even dashed, would imply
 *  a path that doesn't exist), just a flag that this particular leg has
 *  no available road connection. */
function createUnavailableIcon() {
  const html = `<div style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:9999px;background:#FFFFFF;border:2px solid #FF6B35;color:#FF6B35;font-size:13px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.25);">!</div>`;
  return L.divIcon({ html, className: "", iconSize: [22, 22], iconAnchor: [11, 11] });
}

function ClickToPick({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function FitToPoints({ points }: { points: { lat: number; lng: number }[] }) {
  const map = useMap();
  const key = points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join("|");

  useEffect(() => {
    if (points.length === 0) return;
    map.invalidateSize();
    if (points.length === 1) {
      map.flyTo([points[0].lat, points[0].lng], Math.max(map.getZoom(), 11), { duration: 0.6 });
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds, { padding: [56, 56], animate: true, maxZoom: 13 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);

  return null;
}

function MapResizeHandler() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    let isInitialReport = true;
    const observer = new ResizeObserver(() => {
      if (isInitialReport) {
        isInitialReport = false;
        return;
      }
      map.invalidateSize();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function AttributionSetup() {
  const map = useMap();
  useEffect(() => {
    map.attributionControl.setPosition("bottomleft");
    map.attributionControl.setPrefix(false);
  }, [map]);
  return null;
}

const southWest: L.LatLngTuple = [KERALA_BOUNDS.south - 1, KERALA_BOUNDS.west - 1];
const northEast: L.LatLngTuple = [KERALA_BOUNDS.north + 1, KERALA_BOUNDS.east + 1];
const SOFT_BOUNDS = L.latLngBounds(southWest, northEast);

export interface PlannerMapInnerProps {
  start: PlannerStop | null;
  destinations: PlannerStop[];
  legs: RouteLeg[];
  pendingPin: { lat: number; lng: number } | null;
  pickMode: "none" | "start" | "destination";
  onMapClick: (lat: number, lng: number) => void;
  /** The one destination currently highlighted from the side panel (e.g.
   *  clicked in the Destinations list) — its marker and the leg(s)
   *  touching it render in the mint highlight style so "this is the
   *  selected stop" and "this is its route segment" are both obvious. */
  highlightedStopId?: string | null;
  onSelectStop?: (id: string) => void;
}

export default function PlannerMapInner({
  start,
  destinations,
  legs,
  pendingPin,
  pickMode,
  onMapClick,
  highlightedStopId,
  onSelectStop,
}: PlannerMapInnerProps) {
  const markerRefs = useRef<Record<string, L.Marker | null>>({});
  const allPoints = [...(start ? [start] : []), ...destinations];
  const highlightedIndex = highlightedStopId ? destinations.findIndex((d) => d.id === highlightedStopId) : -1;

  return (
    <MapContainer
      center={start ? [start.lat, start.lng] : KERALA_CENTER}
      zoom={start ? 11 : 7}
      minZoom={6}
      maxBounds={SOFT_BOUNDS}
      maxBoundsViscosity={0.8}
      zoomControl={false}
      className="h-full w-full bg-[#e8e6df]"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <AttributionSetup />
      <MapResizeHandler />
      <ClickToPick onPick={onMapClick} />
      <FitToPoints points={allPoints} />

      {legs.map((leg, i) => {
        // Leg i connects allPoints[i] -> allPoints[i+1]. That touches
        // destinations[i-1] (incoming) and destinations[i] (outgoing) in
        // destination-index terms (allPoints[0] is the start, if any).
        const touchesHighlighted = highlightedIndex >= 0 && (i === highlightedIndex || i === highlightedIndex + 1);

        if (leg.status === "ok") {
          return (
            <Polyline
              key={`leg-${i}`}
              positions={leg.coordinates}
              pathOptions={
                touchesHighlighted
                  ? { color: "#A8D5C5", weight: 6, opacity: 0.95 }
                  : { color: "#2D3E50", weight: 4, opacity: 0.7 }
              }
            />
          );
        }

        // Unavailable — never draw a line (would imply a road route that
        // doesn't exist). A small flag marker at the midpoint instead.
        const midLat = (leg.from.lat + leg.to.lat) / 2;
        const midLng = (leg.from.lng + leg.to.lng) / 2;
        return (
          <Marker key={`leg-${i}`} position={[midLat, midLng]} icon={createUnavailableIcon()}>
            <Tooltip sticky>Road route unavailable between these two stops.</Tooltip>
          </Marker>
        );
      })}

      {start && (
        <Marker position={[start.lat, start.lng]} icon={createStartIcon()}>
          <Popup>
            <p className="font-body text-sm font-semibold text-navy">Start: {start.name}</p>
            <p className="font-body text-xs text-text-grey">{start.district}</p>
          </Popup>
        </Marker>
      )}

      {destinations.map((stop, i) => (
        <Marker
          key={stop.id}
          ref={(el) => {
            markerRefs.current[stop.id] = el;
          }}
          position={[stop.lat, stop.lng]}
          icon={createStopIcon(i + 1, stop.id === highlightedStopId)}
          eventHandlers={onSelectStop ? { click: () => onSelectStop(stop.id) } : undefined}
        >
          <Popup>
            <p className="font-body text-sm font-semibold text-navy">
              {i + 1}. {stop.name}
            </p>
            <p className="font-body text-xs text-text-grey">{stop.district}</p>
          </Popup>
        </Marker>
      ))}

      {pendingPin && pickMode === "destination" && (
        <Marker position={[pendingPin.lat, pendingPin.lng]} icon={createPendingIcon()} />
      )}
    </MapContainer>
  );
}
