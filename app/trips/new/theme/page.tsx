import { AppShell } from "@/components/layout/app-shell";
import { ThemeStart } from "@/components/trips/theme-start";
import { getTripTheme } from "@/lib/trip-themes";

/** "Plan by Theme": pick a theme, then (`?theme=`) its places. */
export default async function PlanByThemePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { theme } = await searchParams;
  const themeId = getTripTheme(typeof theme === "string" ? theme : undefined)?.id;

  return (
    <AppShell>
      <ThemeStart key={themeId ?? "themes"} themeId={themeId} />
    </AppShell>
  );
}
