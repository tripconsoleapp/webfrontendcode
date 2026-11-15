import { Suspense } from "react";
import { BookingsContent } from "@/components/operator/bookings-content";

export default function OperatorBookingsPage() {
  return (
    <Suspense fallback={null}>
      <BookingsContent />
    </Suspense>
  );
}
