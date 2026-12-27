/**
 * Shared types for the /plan/chat chat planner — used by both the server
 * route (app/api/plan/chat/route.ts) and the client view
 * (components/plan/chat-view.tsx). Pure data only, no "use client".
 */

import type { TripType } from "./types";

export interface ChatGroup {
  total: number | null;
  boys: number | null;
  girls: number | null;
  staff: number | null;
}

/** The model's full current understanding of the trip. Every field is
 *  carried forward turn to turn by the server (see route.ts's system
 *  prompt) rather than diffed, so the client can always just replace its
 *  local state with whatever the server returns. */
export interface ChatUnderstood {
  tripType: TripType | null;
  placeIds: string[];
  destinationIds: string[];
  roughDays: number | null;
  startDate: string | null;
  endDate: string | null;
  group: ChatGroup;
  startCityId: string | null;
  budgetPerHead: number | null;
  vehicleHint: string | null;
  /** 1-12 — set when the user names a month but not an exact date. */
  month: number | null;
}

export const EMPTY_CHAT_GROUP: ChatGroup = { total: null, boys: null, girls: null, staff: null };

export const EMPTY_UNDERSTOOD: ChatUnderstood = {
  tripType: null,
  placeIds: [],
  destinationIds: [],
  roughDays: null,
  startDate: null,
  endDate: null,
  group: EMPTY_CHAT_GROUP,
  startCityId: null,
  budgetPerHead: null,
  vehicleHint: null,
  month: null,
};

export function isUnderstoodEmpty(u: ChatUnderstood): boolean {
  return (
    u.tripType === null &&
    u.placeIds.length === 0 &&
    u.destinationIds.length === 0 &&
    u.roughDays === null &&
    u.startDate === null &&
    u.endDate === null &&
    u.group.total === null &&
    u.group.boys === null &&
    u.group.girls === null &&
    u.group.staff === null &&
    u.startCityId === null &&
    u.budgetPerHead === null &&
    u.vehicleHint === null &&
    u.month === null
  );
}

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

export interface ChatApiRequestBody {
  message: string;
  history: ChatTurn[];
  understood: ChatUnderstood;
}

export interface ChatApiSuccess {
  ok: true;
  reply: string;
  understood: ChatUnderstood;
  questions: string[];
  unmatched: string[];
}

export interface ChatApiError {
  ok: false;
  error: string;
  /** Set only when no ANTHROPIC_API_KEY is configured — the client shows
   *  a dedicated "not available" screen instead of an inline error. */
  unavailable?: boolean;
}

export type ChatApiResponse = ChatApiSuccess | ChatApiError;

export const CHAT_MESSAGE_MAX_CHARS = 1000;
export const CHAT_RATE_LIMIT_PER_HOUR = 20;

export const CHAT_EXAMPLE_MESSAGES: string[] = [
  "3 days, 40 students, 25 girls and 15 boys, Munnar, 1500 per head, AC bus",
  "ഗുരുവായൂർ ക്ഷേത്രത്തിലേക്ക് 2 ദിവസത്തെ തീർത്ഥാടനം, 20 പേർ",
  "Njangal 15 per, Sabarimala poyi 2 divasam pilgrimage venam",
];
