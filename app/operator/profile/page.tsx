import { Suspense } from "react";
import { ProfileContent } from "@/components/operator/profile-content";

export default function OperatorProfilePage() {
  return (
    <Suspense fallback={null}>
      <ProfileContent />
    </Suspense>
  );
}
