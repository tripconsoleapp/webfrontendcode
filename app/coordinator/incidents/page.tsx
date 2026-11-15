import { Suspense } from "react";
import { IncidentsContent } from "@/components/coordinator/incidents-content";

export default function CoordinatorIncidentsPage() {
  return (
    <Suspense fallback={null}>
      <IncidentsContent />
    </Suspense>
  );
}
