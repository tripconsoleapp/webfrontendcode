import { AppShell } from "@/components/layout/app-shell";
import { StartYourJourney } from "@/components/trips/start-your-journey";
import { TripDraftProvider } from "@/lib/plan/trip-draft";

export default function NewTripPage() {
  return (
    <TripDraftProvider>
      <AppShell>
        <div className="relative -mx-10 -my-10 min-h-[calc(100vh-2px)] overflow-hidden bg-[#FAF8F4] px-10 py-10 xl:-mx-14 xl:-my-12 xl:px-14 xl:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-mint/10 blur-3xl"
          />
          <div className="relative">
            <StartYourJourney />
          </div>
        </div>
      </AppShell>
    </TripDraftProvider>
  );
}
