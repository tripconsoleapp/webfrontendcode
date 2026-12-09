import { RequireAuth } from "@/components/auth/require-auth";
import { MapPlannerLab } from "@/components/map-planner-lab/map-planner-lab";

export const metadata = {
  title: "Map Planner Lab — TripConsole",
};

/**
 * Isolated prototype route — intentionally outside the existing Organizer
 * trip-creation flow (app/trips/create/**) and not linked from any
 * existing navigation. Accessible directly at /organizer/map-planner-lab
 * for evaluation before any decision on integrating it into the real
 * workflow. See components/map-planner-lab/map-planner-lab.tsx for the
 * full implementation notes.
 *
 * Gated with RequireAuth directly, not the full AppShell — AppShell also
 * renders the dashboard Sidebar and page padding meant for standard pages,
 * which would conflict with this page's own full-viewport map layout and
 * header. RequireAuth is the actual auth check AppShell wraps internally;
 * using it alone gives the same protection without that layout conflict.
 */
export default function MapPlannerLabPage() {
  return (
    <RequireAuth>
      <MapPlannerLab />
    </RequireAuth>
  );
}
