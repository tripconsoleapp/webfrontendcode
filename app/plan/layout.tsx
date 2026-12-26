import { TripDraftProvider } from "@/lib/plan/trip-draft";

export default function PlanLayout({ children }: { children: React.ReactNode }) {
  return <TripDraftProvider>{children}</TripDraftProvider>;
}
