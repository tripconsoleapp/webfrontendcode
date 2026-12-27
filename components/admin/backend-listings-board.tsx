"use client";

/**
 * Admin Services, backend mode: the verified, live listings in the backend
 * database (GET /search/listings), by type and place. These are what
 * organizers see in the trip planner.
 */
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { BedDouble, Bus, ChevronLeft, ChevronRight, Compass, Loader2, MapPin, Search, Utensils } from "lucide-react";
import { RoomRatesEditor } from "@/components/admin/room-rates-editor";
import { adminFetch } from "@/lib/admin/backend-client";
import { cn } from "@/lib/cn";
import { DISCOVERY_DESTINATIONS } from "@/lib/discovery-data";
import { KERALA_LOCATIONS } from "@/lib/kerala-locations";

type ListingType = "HOTEL" | "RESTAURANT" | "ACTIVITY" | "VEHICLE";

interface AdminListing {
  id: string;
  type: ListingType;
  title: string;
  description: string | null;
  displayPrice: number;
  priceUnit: string;
  location: { city: string | null; district: string | null };
  locationName?: string | null;
  images?: string[];
  cuisine?: string | null;
  operator?: { businessName: string | null };
  hotelDetails?: { propertyType?: string; starRating: number | null; roomTypes: unknown[] };
  restaurantDetails?: { seatingCapacity: number; vegOnly: boolean; menu?: { items: unknown[] }[] };
  activityDetails?: { activityType: string; durationMinutes: number; maxParticipants: number | null };
  vehicleDetails?: { vehicleType: string; seatingCapacity: number; acType?: string };
}

type Page = { data: AdminListing[]; meta: { totalInDb: number; hasMore: boolean } };

const TYPES: { type: ListingType; label: string; icon: typeof BedDouble }[] = [
  { type: "HOTEL", label: "Hotels", icon: BedDouble },
  { type: "RESTAURANT", label: "Restaurants", icon: Utensils },
  { type: "ACTIVITY", label: "Activities", icon: Compass },
  { type: "VEHICLE", label: "Vehicles", icon: Bus },
];

const PAGE_SIZE = 24;

const PLACES = Array.from(
  new Set([...KERALA_LOCATIONS.map((l) => l.name), ...DISCOVERY_DESTINATIONS.map((d) => d.name)])
).sort((a, b) => a.localeCompare(b));

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function detailLine(l: AdminListing): string {
  if (l.hotelDetails) {
    const stars = l.hotelDetails.starRating ? `${l.hotelDetails.starRating}★ ` : "";
    return `${stars}${l.hotelDetails.propertyType ?? "Hotel"} · ${l.hotelDetails.roomTypes.length} room types`;
  }
  if (l.restaurantDetails) {
    const items = (l.restaurantDetails.menu ?? []).reduce((s, c) => s + c.items.length, 0);
    return `${l.cuisine ?? "Restaurant"} · ${l.restaurantDetails.seatingCapacity} seats · ${items} menu items`;
  }
  if (l.activityDetails) {
    const hours = Math.round((l.activityDetails.durationMinutes / 60) * 10) / 10;
    return `${l.activityDetails.activityType} · ${hours} h${l.activityDetails.maxParticipants ? ` · up to ${l.activityDetails.maxParticipants}` : ""}`;
  }
  if (l.vehicleDetails) {
    return `${l.vehicleDetails.vehicleType} · ${l.vehicleDetails.seatingCapacity} seats${l.vehicleDetails.acType ? ` · ${l.vehicleDetails.acType}` : ""}`;
  }
  return "";
}

export function BackendListingsBoard() {
  const [type, setType] = useState<ListingType>("HOTEL");
  const [place, setPlace] = useState("");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [counts, setCounts] = useState<Partial<Record<ListingType, number>>>({});
  const [result, setResult] = useState<{ key: string; page?: Page; error?: string } | null>(null);
  const [ratesOf, setRatesOf] = useState<AdminListing | null>(null);
  const key = `${type}|${place}|${page}`;

  // Each tab's total, for the tab labels.
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      TYPES.map(async ({ type: t }) => {
        const res = await adminFetch<Page>(`/search/listings?type=${t}&limit=1${place ? `&city=${encodeURIComponent(place)}` : ""}`);
        return [t, res.meta.totalInDb] as const;
      })
    )
      .then((pairs) => !cancelled && setCounts(Object.fromEntries(pairs)))
      .catch(() => !cancelled && setCounts({}));
    return () => {
      cancelled = true;
    };
  }, [place]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ type, limit: String(PAGE_SIZE), page: String(page) });
    if (place) params.set("city", place);
    adminFetch<Page>(`/search/listings?${params}`)
      .then((res) => !cancelled && setResult({ key, page: res }))
      .catch((e: unknown) => !cancelled && setResult({ key, error: e instanceof Error ? e.message : "Couldn't load listings." }));
    return () => {
      cancelled = true;
    };
  }, [type, place, page, key]);

  const loading = !result || result.key !== key;
  const listings = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = !loading ? (result?.page?.data ?? []) : [];
    if (!q) return all;
    return all.filter((l) =>
      [l.title, l.locationName, l.location.city, l.operator?.businessName].some((v) => v?.toLowerCase().includes(q))
    );
  }, [result, loading, query]);
  const total = result?.page?.meta.totalInDb ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex flex-col gap-4" data-testid="backend-listings">
      <p className="font-body text-sm text-text-grey">
        Verified, live listings in the TripConsole backend. These are what organizers see when they plan a trip.
      </p>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Listing type">
        {TYPES.map(({ type: t, label, icon: Icon }) => (
          <button
            key={t}
            role="tab"
            aria-selected={type === t}
            onClick={() => {
              setType(t);
              setPage(1);
            }}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 font-body text-sm font-semibold transition",
              type === t ? "border-navy bg-navy text-white" : "border-navy/15 text-navy hover:border-navy/40"
            )}
          >
            <Icon size={15} /> {label}
            {counts[t] !== undefined && (
              <span className={cn("rounded-full px-2 text-xs", type === t ? "bg-white/20" : "bg-navy/5")}>{counts[t]}</span>
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-grey" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, area or operator on this page"
            className="w-full rounded-xl border border-navy/15 py-2.5 pl-9 pr-3 font-body text-sm outline-none focus:border-navy/40"
          />
        </label>
        <label className="relative sm:w-64">
          <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-grey" />
          <select
            aria-label="Place"
            value={place}
            onChange={(e) => {
              setPlace(e.target.value);
              setPage(1);
            }}
            className="w-full appearance-none rounded-xl border border-navy/15 bg-white py-2.5 pl-9 pr-3 font-body text-sm outline-none focus:border-navy/40"
          >
            <option value="">All places</option>
            {PLACES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <p className="flex items-center gap-2 py-10 font-body text-sm text-text-grey">
          <Loader2 size={16} className="animate-spin" /> Loading listings from the backend…
        </p>
      ) : result?.error ? (
        <p className="rounded-2xl bg-red-50 p-4 font-body text-sm text-red-700">{result.error}</p>
      ) : listings.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-navy/15 p-6 text-center font-body text-sm text-text-grey">
          No {TYPES.find((t) => t.type === type)?.label.toLowerCase()} {place ? `in ${place} ` : ""}
          {query ? "match your search" : "in the backend yet"}.
        </p>
      ) : (
        <>
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
            {total} {TYPES.find((t) => t.type === type)?.label.toLowerCase()}
            {place ? ` in ${place}` : ""} · page {page} of {pages}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {listings.map((l) => (
              <li key={l.id} className={cn("overflow-hidden rounded-2xl border border-navy/10 bg-white", ratesOf?.id === l.id && "sm:col-span-2 xl:col-span-3")} data-listing-id={l.id}>
                <div className="relative h-36 bg-navy/[0.04]">
                  {l.images?.[0] ? (
                    <Image src={l.images[0]} alt="" fill unoptimized className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-navy/25">
                      {(() => {
                        const Icon = TYPES.find((t) => t.type === l.type)?.icon ?? BedDouble;
                        return <Icon size={36} />;
                      })()}
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2 py-0.5 font-body text-[11px] font-semibold text-emerald-700">
                    Verified
                  </span>
                </div>
                <div className="flex flex-col gap-1 p-4">
                  <p className="font-heading text-sm font-semibold text-navy">{l.title}</p>
                  <p className="flex items-center gap-1 font-body text-xs text-text-grey">
                    <MapPin size={12} /> {l.locationName ?? [l.location.city, l.location.district].filter(Boolean).join(", ")}
                  </p>
                  <p className="font-body text-xs text-text-grey">{detailLine(l)}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="truncate font-body text-xs text-text-grey">{l.operator?.businessName}</span>
                    <span className="shrink-0 font-body text-sm font-semibold text-navy">
                      {inr(l.displayPrice)} <span className="text-xs font-normal text-text-grey">{l.priceUnit}</span>
                    </span>
                  </div>
                  {l.type === "HOTEL" && (
                    <button
                      type="button"
                      onClick={() => setRatesOf(ratesOf?.id === l.id ? null : l)}
                      aria-expanded={ratesOf?.id === l.id}
                      className="mt-2 w-fit font-body text-sm font-semibold text-orange underline-offset-2 hover:underline"
                    >
                      {ratesOf?.id === l.id ? "Close rates" : "B2B & selling rates"}
                    </button>
                  )}
                </div>
                {ratesOf?.id === l.id && (
                  <div className="p-4 pt-0">
                    <RoomRatesEditor listingId={l.id} title={l.title} onClose={() => setRatesOf(null)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="flex items-center gap-1 rounded-full border border-navy/15 px-3 py-1.5 font-body text-sm text-navy disabled:opacity-40"
              >
                <ChevronLeft size={15} /> Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                disabled={page >= pages}
                className="flex items-center gap-1 rounded-full border border-navy/15 px-3 py-1.5 font-body text-sm text-navy disabled:opacity-40"
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
