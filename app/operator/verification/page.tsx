import { Suspense } from "react";
import { VerificationContent } from "@/components/operator/verification-content";

export default function OperatorVerificationPage() {
  return (
    <Suspense fallback={null}>
      <VerificationContent />
    </Suspense>
  );
}
