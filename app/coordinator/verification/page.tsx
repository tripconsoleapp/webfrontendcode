import { Suspense } from "react";
import { VerificationContent } from "@/components/coordinator/verification-content";

export default function CoordinatorVerificationPage() {
  return (
    <Suspense fallback={null}>
      <VerificationContent />
    </Suspense>
  );
}
