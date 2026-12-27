import {
  Compass,
  Castle,
  Drama,
  GraduationCap,
  Landmark,
  Mountain,
  TreePine,
  Waves,
  type LucideIcon,
} from "lucide-react";
import type { Region, Theme } from "./types";

/**
 * Photo lookup for /plan/explore. Maps a place/destination/route id to a
 * file under public/places/ — see public/places/README.md for the exact
 * names expected. Empty until real photos are dropped in; every id
 * resolves to null today, which is what drives the themed fallback
 * blocks (see THEME_VISUALS / VISUAL_REGION_TINTS below).
 */
const PLACE_IMAGES: Record<string, string> = {};
const DESTINATION_IMAGES: Record<string, string> = {};
const ROUTE_IMAGES: Record<string, string> = {};

export function getPlaceImage(id: string): string | null {
  return PLACE_IMAGES[id] ?? null;
}

export function getDestinationImage(id: string): string | null {
  return DESTINATION_IMAGES[id] ?? null;
}

export function getRouteImage(id: string): string | null {
  return ROUTE_IMAGES[id] ?? null;
}

export interface ThemeVisual {
  icon: LucideIcon;
  /** Tailwind background class for the tinted fallback block / tile / tag. */
  tintBg: string;
  /** Tailwind text/icon colour class, paired with tintBg. */
  tintFg: string;
  /** Raw hex for the same colour as tintFg — for map marker pins, which
   *  build their icon from an HTML string rather than Tailwind classes. */
  hex: string;
}

export const THEME_VISUALS: Record<Theme, ThemeVisual> = {
  pilgrimage: { icon: Landmark, tintBg: "bg-[#F0E6D2]", tintFg: "text-[#9C7A42]", hex: "#9C7A42" },
  hill: { icon: Mountain, tintBg: "bg-[#DCEEE1]", tintFg: "text-[#3A8457]", hex: "#3A8457" },
  beach: { icon: Waves, tintBg: "bg-[#DCEEF7]", tintFg: "text-[#2E7BA6]", hex: "#2E7BA6" },
  heritage: { icon: Castle, tintBg: "bg-[#F3DED1]", tintFg: "text-[#B5583A]", hex: "#B5583A" },
  cultural: { icon: Drama, tintBg: "bg-[#E1E1F5]", tintFg: "text-[#5252A3]", hex: "#5252A3" },
  nature: { icon: TreePine, tintBg: "bg-[#DCEEE1]", tintFg: "text-[#3A8457]", hex: "#3A8457" },
  adventure: { icon: Compass, tintBg: "bg-[#FFE4D6]", tintFg: "text-orange", hex: "#FF6B35" },
  educational: { icon: GraduationCap, tintBg: "bg-mint/35", tintFg: "text-navy", hex: "#2D3E50" },
};

export type VisualRegion = Region | "hills";

export const REGION_VISUALS: Record<VisualRegion, { tintBg: string; tintFg: string; label: string }> = {
  south: { tintBg: "bg-[#DCEEF7]", tintFg: "text-[#2E7BA6]", label: "South" },
  central: { tintBg: "bg-mint/35", tintFg: "text-navy", label: "Central" },
  north: { tintBg: "bg-[#F0E6D2]", tintFg: "text-[#9C7A42]", label: "North" },
  hills: { tintBg: "bg-[#DCEEE1]", tintFg: "text-[#3A8457]", label: "Hills" },
};

export const ALL_VISUAL_REGIONS: VisualRegion[] = ["south", "central", "north", "hills"];

/** A destination reads as "hills" once any of its places carries the hill
 *  theme (Munnar, Wayanad) — its schema `region` stays central/north, this
 *  is purely a presentation-layer grouping for tinting and filtering. */
export function destinationVisualRegion(region: Region, placeThemes: Theme[][]): VisualRegion {
  if (placeThemes.some((themes) => themes.includes("hill"))) return "hills";
  return region;
}
