"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BusTicketModal } from "@/components/dashboard/bus-ticket-modal";

interface ServiceItem {
  href: string;
  label: string;
  descriptor: string;
  imageUrl: string;
}

const HOTEL: ServiceItem = {
  href: "/book/hotel",
  label: "Hotel",
  descriptor: "Accommodation",
  imageUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80",
};
const BUS_TICKET: ServiceItem = {
  href: "/tickets/search",
  label: "Bus ticket",
  descriptor: "KSRTC",
  imageUrl: "https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=900&q=80",
};
// Reuses the "AC Sleeper Bus" category photo already in the project
// (lib/vehicle-booking-data.ts's IMG.acSleeper) for group/private vehicle
// hire — a separate photo from the Bus ticket card above (KSRTC scheduled
// services) so the two distinct bookings never look interchangeable.
const VEHICLE: ServiceItem = {
  href: "/book/vehicle",
  label: "Vehicle",
  descriptor: "Transport",
  imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80",
};
const RESTAURANT: ServiceItem = {
  href: "/book/restaurant",
  label: "Restaurant",
  descriptor: "Dining",
  imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80",
};
const ACTIVITY: ServiceItem = {
  href: "/book/activity",
  label: "Activity",
  descriptor: "Experiences",
  imageUrl: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=600&q=80",
};

/** One photo tile — a subtle bottom-only darkening behind the title, not
 *  a gradient across the whole image. */
function TileArt({ item }: { item: ServiceItem }) {
  return (
    <>
      <Image src={item.imageUrl} alt="" fill sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
      <div
        className="absolute inset-x-0 bottom-0 h-[45%]"
        style={{ background: "linear-gradient(to top, rgba(20,30,40,0.65), rgba(20,30,40,0))" }}
      />
    </>
  );
}

function TileLabel({ item }: { item: ServiceItem }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-4 sm:p-5">
      <p className="font-body text-[11px] font-semibold uppercase tracking-wide text-white/90">{item.descriptor}</p>
      <p className="mt-0.5 font-serif text-lg text-white sm:text-xl">{item.label}</p>
    </div>
  );
}

/** A tile that navigates straight to its href. */
function ServiceTile({ item, className }: { item: ServiceItem; className?: string }) {
  return (
    <div className={`group relative overflow-hidden rounded-[20px] ${className ?? ""}`}>
      <Link href={item.href} aria-label={item.label} className="absolute inset-0 z-0">
        <TileArt item={item} />
      </Link>
      <TileLabel item={item} />
    </div>
  );
}

/** A tile that opens a panel instead of navigating — used only by the
 *  Bus ticket tile, which opens the compact booking modal. */
function ServiceTileButton({ item, className, onClick }: { item: ServiceItem; className?: string; onClick: () => void }) {
  return (
    <div className={`group relative overflow-hidden rounded-[20px] ${className ?? ""}`}>
      <button type="button" onClick={onClick} aria-label={item.label} className="absolute inset-0 z-0 block w-full text-left">
        <TileArt item={item} />
      </button>
      <TileLabel item={item} />
    </div>
  );
}

/** Asymmetric editorial grid — a tall Hotel tile on the left; on the
 *  right, a wide Bus ticket tile on top (opens the compact booking
 *  panel) with Vehicle, Restaurant and Activity as three smaller tiles
 *  underneath it. */
export function ServiceCollection() {
  const [ticketModalOpen, setTicketModalOpen] = useState(false);

  return (
    <div>
      <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">Just one thing to book?</p>
      <h2 className="mt-1.5 font-serif text-2xl text-navy">Book a single service</h2>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ServiceTile item={HOTEL} className="h-64 lg:h-full" />
        <div className="flex flex-col gap-4">
          <ServiceTileButton item={BUS_TICKET} className="h-40" onClick={() => setTicketModalOpen(true)} />
          <div className="grid grid-cols-3 gap-4">
            <ServiceTile item={VEHICLE} className="h-32" />
            <ServiceTile item={RESTAURANT} className="h-32" />
            <ServiceTile item={ACTIVITY} className="h-32" />
          </div>
        </div>
      </div>

      <BusTicketModal open={ticketModalOpen} onClose={() => setTicketModalOpen(false)} />
    </div>
  );
}
