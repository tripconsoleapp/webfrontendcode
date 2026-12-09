/** Map Planner Lab prototype — isolated local types. Never persisted to
 *  sessionStorage/localStorage; this prototype's entire state lives in
 *  React state for the lifetime of the tab, per the brief's "work
 *  independently using local frontend state" requirement. */
export interface PlannerStop {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
  /** True only when the Organizer typed their own label because a map
   *  click didn't resolve to a named place. */
  customLabel?: boolean;
}

export interface ItineraryItem {
  stopId: string;
  time: string;
}

export interface ItineraryDay {
  id: string;
  name: string;
  items: ItineraryItem[];
}
