import { StickySummaryBar } from "@/components/plan/sticky-summary-bar";
import { ExploreView } from "@/components/plan/explore-view";
import { ALL_THEMES, type Theme } from "@/lib/plan/types";

export default async function PlanExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; theme?: string; dest?: string; q?: string }>;
}) {
  const { mode, theme, dest, q } = await searchParams;
  const resolvedMode = mode === "theme" || mode === "destination" ? mode : null;
  const initialTheme: Theme | null = ALL_THEMES.includes(theme as Theme) ? (theme as Theme) : null;

  return (
    <>
      <StickySummaryBar />
      <ExploreView
        mode={resolvedMode}
        initialTheme={initialTheme}
        initialDestinationId={dest ?? null}
        initialQuery={q ?? ""}
      />
    </>
  );
}
