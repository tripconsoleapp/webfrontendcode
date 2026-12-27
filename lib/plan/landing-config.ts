/**
 * Config for the public /welcome landing page only — nothing else in
 * /plan reads this. One place to flip on partner logos once a real
 * partnership exists, and to drop in real photography as it becomes
 * available, without touching the page itself.
 */

/** Set true only once KSRTC/KTDC logo files exist under /public/images/partners
 *  AND a real partnership has been confirmed — the copy on the landing
 *  page never claims a partnership on its own, this flag is what reveals
 *  the logos. Stays false (nothing shown) until someone deliberately
 *  flips it. */
export const partnersConfirmed = false;

export const partnerLogos: { id: "ksrtc" | "ktdc"; name: string; src: string }[] = [
  { id: "ksrtc", name: "KSRTC", src: "/images/partners/ksrtc-logo.png" },
  { id: "ktdc", name: "KTDC", src: "/images/partners/ktdc-logo.png" },
];

export interface LandingPhotoSlot {
  /** Null until a real photo is dropped in — set this one field and the
   *  plain-colour fallback below is replaced automatically. */
  src: string | null;
  alt: string;
  /** Tailwind background class used while src is null. */
  fallbackClassName: string;
}

export const LANDING_PHOTOS: Record<
  "hero" | "doorTheme" | "doorDestination" | "doorChat" | "routes",
  LandingPhotoSlot
> = {
  hero: {
    src: null,
    alt: "A group of travellers on a Kerala backwater houseboat",
    fallbackClassName: "bg-mint/35",
  },
  doorTheme: {
    src: null,
    alt: "",
    fallbackClassName: "bg-navy",
  },
  doorDestination: {
    src: null,
    alt: "",
    fallbackClassName: "bg-mint",
  },
  doorChat: {
    src: null,
    alt: "",
    fallbackClassName: "bg-navy-800",
  },
  routes: {
    src: null,
    alt: "One of Trip.Console's ready-made Kerala routes",
    fallbackClassName: "bg-orange/15",
  },
};
