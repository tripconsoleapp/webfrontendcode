import { cn } from "@/lib/cn";

type Theme = "backwaters" | "wildlife" | "hills" | "beach" | "heritage" | "generic";

/** Keyword match against the real (fictional-trip) destination string —
 *  deliberately simple and deterministic, never random, so the same
 *  destination always renders the same artwork. */
function themeFor(destination: string): Theme {
  const d = destination.toLowerCase();
  if (d.includes("alleppey") || d.includes("backwater") || d.includes("kumarakom")) return "backwaters";
  if (d.includes("wayanad") || d.includes("thekkady") || d.includes("periyar")) return "wildlife";
  if (d.includes("munnar") || d.includes("idukki")) return "hills";
  if (d.includes("kovalam") || d.includes("beach") || d.includes("varkala")) return "beach";
  if (d.includes("guruvayur") || d.includes("temple") || d.includes("heritage")) return "heritage";
  return "generic";
}

const THEME_GRADIENT: Record<Theme, string> = {
  backwaters: "from-navy to-[#3d5268]",
  wildlife: "from-[#1c2733] to-navy",
  hills: "from-navy to-[#26333f]",
  beach: "from-orange/90 to-navy",
  heritage: "from-navy to-orange/80",
  generic: "from-navy to-[#3d5268]",
};

/**
 * Phase 4 (Field Ops redesign) — "destination imagery where suitable,"
 * without any external image URL (never random or broken, per the
 * brief): a small set of local, hand-drawn inline SVG illustrations keyed
 * by a deterministic destination-keyword match. Zero network requests, so
 * it can never fail to load. Used by assignment cards, trip cards, and the
 * dashboard's featured-assignment card.
 */
export function DestinationArt({ destination, className }: { destination: string; className?: string }) {
  const theme = themeFor(destination);

  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br", THEME_GRADIENT[theme], className)}>
      <svg viewBox="0 0 300 120" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {theme === "backwaters" && (
          <>
            <path d="M0 80 Q 40 65 80 80 T 160 80 T 240 80 T 300 80 V120 H0 Z" fill="var(--color-mint)" opacity="0.35" />
            <path d="M0 95 Q 40 82 80 95 T 160 95 T 240 95 T 300 95 V120 H0 Z" fill="var(--color-mint)" opacity="0.55" />
            <rect x="110" y="55" width="70" height="22" rx="3" fill="var(--color-orange)" opacity="0.85" />
            <rect x="130" y="40" width="10" height="18" fill="var(--color-orange)" opacity="0.85" />
          </>
        )}
        {theme === "wildlife" && (
          <>
            <path d="M0 90 L40 50 L70 90 Z" fill="var(--color-mint)" opacity="0.3" />
            <path d="M50 95 L95 40 L140 95 Z" fill="var(--color-mint)" opacity="0.45" />
            <path d="M110 95 L150 55 L190 95 Z" fill="var(--color-mint)" opacity="0.3" />
            <circle cx="230" cy="35" r="16" fill="var(--color-orange)" opacity="0.7" />
          </>
        )}
        {theme === "hills" && (
          <>
            <path d="M0 70 Q 60 40 120 65 T 300 55 V120 H0 Z" fill="var(--color-mint)" opacity="0.35" />
            <path d="M0 90 Q 70 60 150 85 T 300 80 V120 H0 Z" fill="var(--color-mint)" opacity="0.5" />
          </>
        )}
        {theme === "beach" && (
          <>
            <circle cx="245" cy="30" r="20" fill="var(--color-mint)" opacity="0.8" />
            <path d="M0 85 Q 50 72 100 85 T 200 85 T 300 85 V120 H0 Z" fill="var(--color-mint)" opacity="0.35" />
            <path d="M0 100 Q 50 90 100 100 T 200 100 T 300 100 V120 H0 Z" fill="var(--color-mint)" opacity="0.5" />
          </>
        )}
        {theme === "heritage" && (
          <>
            <rect x="130" y="60" width="40" height="35" fill="var(--color-mint)" opacity="0.5" />
            <path d="M125 60 L150 25 L175 60 Z" fill="var(--color-mint)" opacity="0.7" />
            <rect x="145" y="15" width="10" height="12" fill="var(--color-mint)" opacity="0.7" />
          </>
        )}
        {theme === "generic" && (
          <>
            <path d="M0 95 L70 45 L130 95 Z" fill="var(--color-mint)" opacity="0.3" />
            <path d="M90 95 L160 35 L230 95 Z" fill="var(--color-mint)" opacity="0.4" />
            <circle cx="250" cy="30" r="14" fill="var(--color-orange)" opacity="0.7" />
          </>
        )}
      </svg>
    </div>
  );
}
