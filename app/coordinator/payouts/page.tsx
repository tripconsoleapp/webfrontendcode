import { Suspense } from "react";
import { PayoutsContent } from "@/components/coordinator/payouts-content";

export default function CoordinatorPayoutsPage() {
  return (
    <Suspense fallback={null}>
      <PayoutsContent />
    </Suspense>
  );
}
