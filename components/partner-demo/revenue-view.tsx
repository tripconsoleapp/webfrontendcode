"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listAllRequests } from "@/lib/plan/api-mock";
import type { TripRequest } from "@/lib/plan/api";
import { formatRupees } from "@/lib/plan/estimate";
import { computeRequestRevenue, type RequestRevenueBreakdown } from "@/lib/plan/revenue";

function toCsv(breakdowns: RequestRevenueBreakdown[]): string {
  const header = ["requestId", "partnerId", "partnerName", "partnerType", "itemCount", "gross", "tripConsoleShare", "partnerPayout"];
  const rows: string[] = [header.join(",")];
  for (const b of breakdowns) {
    for (const line of b.lines) {
      rows.push(
        [
          b.requestId,
          line.partnerId,
          `"${line.partnerName.replace(/"/g, '""')}"`,
          line.partnerType ?? "",
          line.itemCount,
          line.gross,
          line.tripConsoleShare,
          line.partnerPayout,
        ].join(",")
      );
    }
  }
  return rows.join("\n");
}

export function PartnerDemoRevenueView() {
  const [requests, setRequests] = useState<TripRequest[] | null>(null);

  useEffect(() => {
    listAllRequests().then(setRequests);
  }, []);

  const breakdowns = useMemo(() => (requests ?? []).map(computeRequestRevenue), [requests]);

  const grandTotal = useMemo(
    () => ({
      gross: breakdowns.reduce((s, b) => s + b.totalGross, 0),
      tripConsoleShare: breakdowns.reduce((s, b) => s + b.totalTripConsoleShare, 0),
      partnerPayout: breakdowns.reduce((s, b) => s + b.totalPartnerPayout, 0),
    }),
    [breakdowns]
  );

  function exportCsv() {
    const csv = toCsv(breakdowns);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "trip-console-revenue.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-navy">Partner demo — revenue</h1>
        <Badge variant="orange" className="normal-case tracking-normal">Internal, demo data</Badge>
      </div>
      <p className="mt-2 max-w-prose text-sm text-text-grey">
        Internal only — never shown to the traveller. Every rate here is a placeholder (see lib/plan/data/partners.json);
        confirm real commission and profit-share terms before relying on this for anything.
      </p>

      {requests !== null && requests.length > 0 && (
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            Export CSV
          </Button>
        </div>
      )}

      {requests === null && <p className="mt-6 text-sm text-text-grey">Loading…</p>}
      {requests !== null && requests.length === 0 && (
        <p className="mt-6 text-sm text-text-grey">No requests in this browser yet.</p>
      )}

      <div className="mt-6 flex flex-col gap-6">
        {breakdowns.map((breakdown) => (
          <div key={breakdown.requestId} className="border border-navy/10 px-4 py-4">
            <p className="text-sm font-semibold text-navy">{breakdown.requestId}</p>

            <table className="mt-3 w-full text-left text-sm">
              <thead>
                <tr className="border-b border-navy/10 text-xs uppercase tracking-wide text-text-grey">
                  <th className="py-2 pr-3 font-medium">Partner</th>
                  <th className="py-2 pr-3 font-medium">Items</th>
                  <th className="py-2 pr-3 text-right font-medium">Gross</th>
                  <th className="py-2 pr-3 text-right font-medium">Trip.Console</th>
                  <th className="py-2 text-right font-medium">Partner payout</th>
                </tr>
              </thead>
              <tbody>
                {breakdown.lines.map((line) => (
                  <tr key={line.partnerId} className="border-b border-navy/5 last:border-b-0">
                    <td className="py-2 pr-3 text-navy">
                      {line.partnerName}
                      {line.rateApplied !== null && (
                        <span className="ml-1.5 text-xs tabular-nums text-text-grey">({line.rateApplied}%)</span>
                      )}
                    </td>
                    <td className="py-2 pr-3 tabular-nums text-text-grey">{line.itemCount}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-navy">{formatRupees(line.gross)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-navy">{formatRupees(line.tripConsoleShare)}</td>
                    <td className="py-2 text-right tabular-nums text-navy">{formatRupees(line.partnerPayout)}</td>
                  </tr>
                ))}
                {breakdown.lines.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-2 text-text-grey">No billable items.</td>
                  </tr>
                )}
              </tbody>
            </table>

            <p className="mt-2 text-right text-sm tabular-nums text-navy">
              Total: {formatRupees(breakdown.totalGross)} gross · {formatRupees(breakdown.totalTripConsoleShare)} Trip.Console ·{" "}
              {formatRupees(breakdown.totalPartnerPayout)} to partners
            </p>
          </div>
        ))}
      </div>

      {breakdowns.length > 0 && (
        <div className="mt-6 border-t border-navy/20 pt-4">
          <p className="text-right text-sm font-semibold tabular-nums text-navy">
            Grand total: {formatRupees(grandTotal.gross)} gross · {formatRupees(grandTotal.tripConsoleShare)} Trip.Console ·{" "}
            {formatRupees(grandTotal.partnerPayout)} to partners
          </p>
        </div>
      )}
    </main>
  );
}
