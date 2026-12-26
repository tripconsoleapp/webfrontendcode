"use client";

import { getInboxRequest, submitInboxRequest } from "./demo-inbox";
import { TripRecord, getBasicsSummary, getDestinationsSummary } from "./listing-draft";
import { formatCurrency, formatDateRange } from "./mock-trips";
import { currentCostSnapshot } from "./trip-operations";
import { getSelectedTripTheme } from "./trip-theme-store";

/** Sends a trip's current cost snapshot to the Admin Panel (demo inbox)
 *  while it waits for verification. Does nothing if the trip isn't waiting,
 *  or if this snapshot was already sent. */
export function sendTripInboxRequest(record: TripRecord) {
  if (record.verification.status !== "pending" && record.verification.status !== "in_review") return;
  const snapshot = currentCostSnapshot(record.costSnapshots);
  if (!snapshot) return;
  const id = `trip:${record.id}`;
  if (getInboxRequest(id)?.snapshotId === snapshot.id) return;

  const basics = getBasicsSummary();
  const destinations = getDestinationsSummary();
  const theme = getSelectedTripTheme();
  const travellers = snapshot.totalTravelerCount ?? basics?.participantCount ?? 0;
  const dates = basics?.startDate && basics?.endDate ? formatDateRange(basics.startDate, basics.endDate) : "";

  submitInboxRequest({
    id,
    kind: "trip",
    title: basics?.tripName || "Untitled trip",
    subtitle: [record.reference, `${travellers} travellers`].filter(Boolean).join(" · "),
    snapshotId: snapshot.id,
    details: [
      ["Reference", record.reference ?? "—"],
      ["Route", destinations?.routeLabel || "—"],
      ...(theme ? [["Theme", theme.label] as [string, string]] : []),
      ["Dates", dates || "—"],
      ["Travellers", String(travellers)],
      ["Cost snapshot", `${formatCurrency(snapshot.total)} (version ${snapshot.version})`],
    ],
    documents: [],
  });
}
