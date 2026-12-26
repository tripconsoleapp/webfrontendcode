import type { TripType } from "./types";

export interface SafetyChecklistItem {
  id: string;
  label: string;
}

const SCHOOL_COLLEGE_ITEMS: SafetyChecklistItem[] = [
  { id: "staff-accompanies", label: "A teacher or staff member accompanies the group" },
  { id: "female-staff", label: "At least one female staff member travels with the girls" },
  { id: "parental-consent", label: "Parental consent letters are collected" },
  { id: "emergency-contacts", label: "Emergency contact list is ready" },
  { id: "no-night-driving", label: "No night driving after 9 pm unless approved" },
];

const PILGRIMAGE_ITEMS: SafetyChecklistItem[] = [
  { id: "darshan-timings", label: "Darshan timings and queue rules are checked" },
];

// Not specified in the brief for corporate/family trips — this single
// item is the one that's universal regardless of trip type, reused here
// as a reasonable minimum rather than inventing a longer list.
const GENERIC_ITEMS: SafetyChecklistItem[] = [
  { id: "emergency-contacts", label: "Emergency contact list is ready" },
];

export function getSafetyChecklistItems(tripType: TripType | null): SafetyChecklistItem[] {
  if (tripType === "school" || tripType === "college") return SCHOOL_COLLEGE_ITEMS;
  if (tripType === "pilgrimage") return PILGRIMAGE_ITEMS;
  return GENERIC_ITEMS;
}
