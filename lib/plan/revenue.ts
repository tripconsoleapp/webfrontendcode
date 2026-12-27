/**
 * Revenue share model — internal only. Nothing in this file is ever shown
 * to the traveller; it exists for /partner-demo/revenue (an unlinked
 * internal demo screen) and whatever ops tooling eventually replaces it.
 *
 * Computes, per partner, what a request's confirmed+pending items are
 * worth, what Trip.Console keeps, and what the partner is owed. Declined
 * items earn nobody anything and are excluded.
 */

import { getPartner } from "./data";
import type { RequestItem, TripRequest } from "./api";
import type { Partner, PartnerType } from "./types";

export interface PartnerRevenueLine {
  partnerId: string;
  partnerName: string;
  partnerType: PartnerType | null;
  /** Sum of item amounts attributed to this partner. */
  gross: number;
  /** What Trip.Console keeps — commission, or (for KSRTC) its profit-share cut. */
  tripConsoleShare: number;
  /** What the partner is owed — gross minus tripConsoleShare. */
  partnerPayout: number;
  /** The rate actually applied (commissionRate, or profitShareRate for KSRTC). Null when no partner could be resolved. */
  rateApplied: number | null;
  itemCount: number;
}

export interface RequestRevenueBreakdown {
  requestId: string;
  lines: PartnerRevenueLine[];
  totalGross: number;
  totalTripConsoleShare: number;
  totalPartnerPayout: number;
}

const UNASSIGNED_KEY = "unassigned";

function rateFor(partner: Partner): number {
  return partner.type === "ksrtc" ? partner.profitShareRate ?? 0 : partner.commissionRate;
}

/** Items with no resolvable partner (a null partnerId, or an id that
 *  doesn't match anything in partners.json — e.g. an older localStorage
 *  request created before a partner was wired up) are pooled under an
 *  honest "Unassigned" line instead of being silently dropped or crashing
 *  the page. */
function resolvePartner(item: RequestItem): Partner | null {
  if (!item.partnerId) return null;
  return getPartner(item.partnerId) ?? null;
}

export function computeRequestRevenue(request: TripRequest): RequestRevenueBreakdown {
  const byKey = new Map<string, PartnerRevenueLine>();

  for (const item of request.items) {
    if (item.status === "declined") continue;
    const partner = resolvePartner(item);
    const key = partner?.id ?? UNASSIGNED_KEY;
    const rate = partner ? rateFor(partner) : null;
    const existing = byKey.get(key);
    const gross = (existing?.gross ?? 0) + item.amount;
    const tripConsoleShare = rate !== null ? Math.round(gross * (rate / 100)) : 0;

    byKey.set(key, {
      partnerId: key,
      partnerName: partner?.name ?? "Unassigned (no partner linked)",
      partnerType: partner?.type ?? null,
      gross,
      tripConsoleShare,
      partnerPayout: gross - tripConsoleShare,
      rateApplied: rate,
      itemCount: (existing?.itemCount ?? 0) + 1,
    });
  }

  const lines = [...byKey.values()].sort((a, b) => b.gross - a.gross);
  return {
    requestId: request.id,
    lines,
    totalGross: lines.reduce((sum, l) => sum + l.gross, 0),
    totalTripConsoleShare: lines.reduce((sum, l) => sum + l.tripConsoleShare, 0),
    totalPartnerPayout: lines.reduce((sum, l) => sum + l.partnerPayout, 0),
  };
}
