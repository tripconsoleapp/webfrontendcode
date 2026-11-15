import { Suspense } from "react";
import { OverviewContent } from "@/components/operator/overview-content";

export default function OperatorDashboardPage() {
  return (
    <Suspense fallback={null}>
      <OverviewContent />
    </Suspense>
  );
}
