import { Suspense } from "react";
import { ListingsContent } from "@/components/operator/listings-content";

export default function OperatorListingsPage() {
  return (
    <Suspense fallback={null}>
      <ListingsContent />
    </Suspense>
  );
}
