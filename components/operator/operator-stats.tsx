/** Mirrors the stat-tile convention already used by Wallet
 *  (components/wallet/wallet-stats.tsx) rather than inventing a new one. */
export function OperatorStats({
  totalListings,
  activeListings,
  pendingListings,
  assignedBookings,
}: {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  assignedBookings: number;
}) {
  const STATS = [
    { label: "Total Listings", value: totalListings },
    { label: "Active Listings", value: activeListings },
    { label: "Pending Review", value: pendingListings },
    { label: "Assigned Bookings", value: assignedBookings },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {STATS.map((stat) => (
        <div key={stat.label} className="rounded-2xl border border-navy/10 bg-white p-6">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{stat.label}</p>
          <p className="mt-2 font-heading text-2xl font-bold text-navy">{stat.value}</p>
        </div>
      ))}
    </div>
  );
}
