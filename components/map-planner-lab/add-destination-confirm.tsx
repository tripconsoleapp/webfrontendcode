"use client";

import { useEffect, useState } from "react";
import { MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GeocodedPlace } from "@/lib/geocoding";

interface AddDestinationConfirmProps {
  pin: { lat: number; lng: number };
  place: GeocodedPlace | null;
  geocoding: boolean;
  onConfirm: (place: GeocodedPlace) => void;
  onCancel: () => void;
}

/**
 * Map Planner Lab prototype — "Show a clear confirmation before adding
 * the selected point" for a map-clicked destination. When reverse
 * geocoding comes back with nothing better than a generic "Dropped pin"
 * label, this switches to a free-text field so the Organizer can give
 * the stop a real name instead — satisfying "If a map click does not
 * identify a named place, allow a custom destination label."
 */
export function AddDestinationConfirm({ pin, place, geocoding, onConfirm, onCancel }: AddDestinationConfirmProps) {
  const needsCustomLabel = !geocoding && (!place || place.name === "Dropped pin");
  const [customLabel, setCustomLabel] = useState("");

  useEffect(() => {
    if (needsCustomLabel) setCustomLabel("");
  }, [needsCustomLabel, pin.lat, pin.lng]);

  function handleConfirm() {
    if (needsCustomLabel) {
      const name = customLabel.trim();
      if (!name) return;
      onConfirm({ id: `custom-${pin.lat.toFixed(5)},${pin.lng.toFixed(5)}`, name, district: "Custom location", lat: pin.lat, lng: pin.lng });
      return;
    }
    if (place) onConfirm(place);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Confirm destination" className="fixed inset-0 z-[70] flex items-center justify-center bg-navy/40 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-navy">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange/10 text-orange">
              <MapPin size={16} />
            </span>
            Add this destination?
          </h2>
          <button type="button" onClick={onCancel} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-grey hover:bg-navy/5 hover:text-navy">
            <X size={16} />
          </button>
        </div>

        <div className="mt-4">
          {geocoding ? (
            <p className="font-body text-sm text-text-grey">Looking up this location...</p>
          ) : needsCustomLabel ? (
            <div className="flex flex-col gap-2">
              <p className="font-body text-sm text-text-grey">We couldn&rsquo;t identify a named place here. Give this stop a label:</p>
              <Input
                label="Destination Label"
                autoFocus
                placeholder="e.g. Scenic viewpoint, Roadside stop"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
              />
              <p className="font-body text-[11px] text-text-grey">
                {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
              </p>
            </div>
          ) : (
            place && (
              <div>
                <p className="font-heading text-lg text-navy">{place.name}</p>
                <p className="mt-0.5 font-body text-sm text-text-grey">{place.district}</p>
              </div>
            )
          )}
        </div>

        <div className="mt-5 flex gap-3">
          <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="accent" className="flex-1" disabled={geocoding || (needsCustomLabel && !customLabel.trim())} onClick={handleConfirm}>
            Add Destination
          </Button>
        </div>
      </div>
    </div>
  );
}
