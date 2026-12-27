import { StickySummaryBar } from "@/components/plan/sticky-summary-bar";
import { ExploreView } from "@/components/plan/explore-view";
import { ALL_THEMES, ALL_TRIP_TYPES, type Theme, type TripType } from "@/lib/plan/types";

export default async function PlanExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; theme?: string; dest?: string; q?: string; internal?: string; type?: string }>;
}) {
  const { mode, theme, dest, q, internal, type } = await searchParams;
  const resolvedMode = mode === "theme" || mode === "destination" || mode === "routes" ? mode : null;
  const initialTheme: Theme | null = ALL_THEMES.includes(theme as Theme) ? (theme as Theme) : null;
  const initialTripType: TripType | null = ALL_TRIP_TYPES.includes(type as TripType) ? (type as TripType) : null;

  return (
    <>
      <StickySummaryBar continueHref="/plan/cart" />
      <ExploreView
        mode={resolvedMode}
        initialTheme={initialTheme}
        initialDestinationId={dest ?? null}
        initialQuery={q ?? ""}
        internal={internal === "1"}
        initialTripType={initialTripType}
      />
    </>
  );
}
