import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { KERALA_LOCATIONS } from "@/lib/kerala-locations";
import { DESTINATIONS, PLACES } from "@/lib/plan/data";
import {
  CHAT_MESSAGE_MAX_CHARS,
  CHAT_RATE_LIMIT_PER_HOUR,
  EMPTY_UNDERSTOOD,
  type ChatApiRequestBody,
  type ChatApiResponse,
  type ChatGroup,
  type ChatTurn,
  type ChatUnderstood,
} from "@/lib/plan/chat";
import { TRIP_TYPE_LABELS, type TripType } from "@/lib/plan/types";

export const runtime = "nodejs";

// ============================================================
// Rate limiting — 20 messages/hour per browser session, identified by a
// cookie id (not an account: the chat planner is usable before sign-in).
// In-memory only, like the rest of this app's mock service layer: good
// enough for one dev/demo server, not meant to survive a server restart
// or scale across processes. A real backend would move this to Redis.
// ============================================================

const SESSION_COOKIE = "plan_chat_sid";
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const rateLimitStore = new Map<string, number[]>();

function checkRateLimit(sessionId: string): boolean {
  const now = Date.now();
  const recent = (rateLimitStore.get(sessionId) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= CHAT_RATE_LIMIT_PER_HOUR) {
    rateLimitStore.set(sessionId, recent);
    return false;
  }
  recent.push(now);
  rateLimitStore.set(sessionId, recent);
  return true;
}

async function getOrCreateSessionId(): Promise<{ sessionId: string; isNew: boolean }> {
  const store = await cookies();
  const existing = store.get(SESSION_COOKIE)?.value;
  if (existing) return { sessionId: existing, isNew: false };
  return { sessionId: randomUUID(), isNew: true };
}

function withSessionCookie(res: NextResponse, sessionId: string): NextResponse {
  res.cookies.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  return res;
}

function jsonError(body: ChatApiResponse, status: number, sessionId: string): NextResponse {
  return withSessionCookie(NextResponse.json(body, { status }), sessionId);
}

// ============================================================
// Tool schema — the model must answer by calling update_trip. This is
// the ONLY way it can respond; tool_choice below forces it, so there is
// no free-text path where it could invent something outside this shape.
// ============================================================

const TOOL_NAME = "update_trip";
const TRIP_TYPES: TripType[] = ["school", "college", "corporate", "pilgrimage", "family"];

function toolSchema() {
  return {
    name: TOOL_NAME,
    description:
      "Record the full current understanding of the group's trip plan, after this message. Always call this — never reply with plain text.",
    input_schema: {
      type: "object" as const,
      properties: {
        tripType: { type: ["string", "null"], enum: [...TRIP_TYPES, null] },
        placeIds: { type: "array", items: { type: "string" } },
        destinationIds: { type: "array", items: { type: "string" } },
        roughDays: { type: ["number", "null"] },
        startDate: { type: ["string", "null"], description: "ISO date, yyyy-mm-dd" },
        endDate: { type: ["string", "null"], description: "ISO date, yyyy-mm-dd" },
        group: {
          type: "object",
          properties: {
            total: { type: ["number", "null"] },
            boys: { type: ["number", "null"] },
            girls: { type: ["number", "null"] },
            staff: { type: ["number", "null"] },
          },
          required: ["total", "boys", "girls", "staff"],
        },
        startCityId: { type: ["string", "null"] },
        budgetPerHead: { type: ["number", "null"], description: "Rupees per head" },
        vehicleHint: { type: ["string", "null"], description: "Free text, e.g. 'AC bus'" },
        month: { type: ["number", "null"], description: "1-12, used when an exact date isn't known" },
        reply: { type: "string", description: "A short, friendly reply in the user's own language" },
        questions: { type: "array", items: { type: "string" }, description: "Missing information to ask for" },
        unmatched: {
          type: "array",
          items: { type: "string" },
          description: "Things the user asked for that aren't in the allowed lists",
        },
      },
      required: [
        "tripType",
        "placeIds",
        "destinationIds",
        "roughDays",
        "startDate",
        "endDate",
        "group",
        "startCityId",
        "budgetPerHead",
        "vehicleHint",
        "month",
        "reply",
        "questions",
        "unmatched",
      ],
    },
  };
}

function buildSystemPrompt(): string {
  const destinationsList = DESTINATIONS.map((d) => `- ${d.id}: ${d.name} (${d.nameMl})`).join("\n");
  const placesList = PLACES.map(
    (p) => `- ${p.id}: ${p.name} (${p.nameMl}) — destination: ${p.destinationId} — themes: ${p.themes.join(", ")}`
  ).join("\n");
  const citiesList = KERALA_LOCATIONS.map((c) => `- ${c.id}: ${c.name}`).join("\n");
  const tripTypesList = TRIP_TYPES.map((t) => `${t} (${TRIP_TYPE_LABELS[t]})`).join(", ");

  return `You are the trip-planning chat assistant for Trip.Console, a Kerala group and pilgrimage trip planning platform.

Your only job each turn is to call the ${TOOL_NAME} tool. Never answer in plain text.

Rules:
- Only choose ids from the allowed lists below. Never invent a place, destination, city, hotel, vehicle or price. If the user names something not in these lists, do not guess which real entry they mean — put the thing they said under "unmatched" instead, in their own words.
- Reply in the same language the user wrote in: English, Malayalam (Malayalam script), or Manglish (Malayalam written with English letters). Keep "reply" short, one or two sentences.
- Your tool call must represent the FULL current understanding of the trip, carried forward from the whole conversation so far (given to you below as "Current understanding so far"), not just what this message changed. Keep every value already established unless the user's new message changes or removes it.
- If trip type, dates (or at least a rough number of days), or group size are still missing, ask for them under "questions" — short, specific questions — while still filling in whatever you do already know.
- When you know boys, girls and staff, they must add up to total.
- Never fill in a number the user didn't state or imply.

Allowed trip types: ${tripTypesList}

Allowed destinations (id: name (Malayalam name)):
${destinationsList}

Allowed places (id: name (Malayalam name) — destination — themes):
${placesList}

Allowed start-city ids (id: name):
${citiesList}`;
}

// ============================================================
// Validation — the model's tool call is untrusted input. Every id is
// checked against the real data lists; anything that doesn't match is
// dropped from the structured draft and surfaced as text instead, so a
// hallucinated id can never silently end up in the user's cart.
// ============================================================

function clampInt(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return !Number.isNaN(Date.parse(value));
}

function clampGroup(raw: unknown): ChatGroup {
  const g = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const boys = clampInt(g.boys, 0, 2000);
  const girls = clampInt(g.girls, 0, 2000);
  const staff = clampInt(g.staff, 0, 500);
  let total = clampInt(g.total, 0, 5000);
  if (boys !== null && girls !== null && staff !== null) {
    total = boys + girls + staff;
  }
  return { total, boys, girls, staff };
}

/** Validates the model's tool input against the real data lists. Returns
 *  the clamped draft plus a note for every id that didn't match anything
 *  real — appended to "unmatched" even if the model forgot to mention it
 *  itself, so nothing invented can enter the cart silently. */
function clampUnderstood(raw: unknown): { understood: ChatUnderstood; droppedNotes: string[] } {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const droppedNotes: string[] = [];

  const rawPlaceIds = Array.isArray(r.placeIds) ? r.placeIds.filter((id): id is string => typeof id === "string") : [];
  const placeIds = rawPlaceIds.filter((id) => {
    const ok = PLACES.some((p) => p.id === id);
    if (!ok) droppedNotes.push(`Place id not recognised: ${id}`);
    return ok;
  });

  const rawDestIds = Array.isArray(r.destinationIds)
    ? r.destinationIds.filter((id): id is string => typeof id === "string")
    : [];
  const destinationIds = rawDestIds.filter((id) => {
    const ok = DESTINATIONS.some((d) => d.id === id);
    if (!ok) droppedNotes.push(`Destination id not recognised: ${id}`);
    return ok;
  });

  const tripType = TRIP_TYPES.includes(r.tripType as TripType) ? (r.tripType as TripType) : null;

  let startCityId: string | null = null;
  if (typeof r.startCityId === "string") {
    if (KERALA_LOCATIONS.some((c) => c.id === r.startCityId)) {
      startCityId = r.startCityId;
    } else {
      droppedNotes.push(`Start city id not recognised: ${r.startCityId}`);
    }
  }

  const understood: ChatUnderstood = {
    tripType,
    placeIds,
    destinationIds,
    roughDays: clampInt(r.roughDays, 1, 60),
    startDate: isIsoDate(r.startDate) ? r.startDate : null,
    endDate: isIsoDate(r.endDate) ? r.endDate : null,
    group: clampGroup(r.group),
    startCityId,
    budgetPerHead: clampInt(r.budgetPerHead, 0, 200000),
    vehicleHint: typeof r.vehicleHint === "string" ? r.vehicleHint.slice(0, 80) : null,
    month: clampInt(r.month, 1, 12),
  };

  return { understood, droppedNotes };
}

function cleanStringArray(raw: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    .slice(0, maxItems)
    .map((x) => x.slice(0, maxLen));
}

export async function GET() {
  return NextResponse.json({ available: Boolean(process.env.ANTHROPIC_API_KEY) });
}

export async function POST(request: Request) {
  const { sessionId } = await getOrCreateSessionId();

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return jsonError(
      { ok: false, error: "Chat planner is not available right now, use themes or destinations.", unavailable: true },
      503,
      sessionId
    );
  }

  if (!checkRateLimit(sessionId)) {
    return jsonError(
      {
        ok: false,
        error: "You've reached the limit of 20 messages an hour for the chat planner. Try again later, or use themes or destinations.",
      },
      429,
      sessionId
    );
  }

  let body: ChatApiRequestBody;
  try {
    body = await request.json();
  } catch {
    return jsonError({ ok: false, error: "That message couldn't be read. Please try again." }, 400, sessionId);
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return jsonError({ ok: false, error: "Message can't be empty." }, 400, sessionId);
  }
  if (message.length > CHAT_MESSAGE_MAX_CHARS) {
    return jsonError(
      { ok: false, error: `Messages are limited to ${CHAT_MESSAGE_MAX_CHARS} characters.` },
      400,
      sessionId
    );
  }

  const history: ChatTurn[] = Array.isArray(body.history)
    ? body.history
        .filter((h): h is ChatTurn => h && (h.role === "user" || h.role === "assistant") && typeof h.text === "string")
        .slice(-12)
    : [];
  const understoodSoFar: ChatUnderstood = body.understood ?? EMPTY_UNDERSTOOD;

  const messages = [
    ...history.map((h) => ({ role: h.role, content: h.text.slice(0, CHAT_MESSAGE_MAX_CHARS) })),
    {
      role: "user" as const,
      content: `Current understanding so far (JSON): ${JSON.stringify(understoodSoFar)}\n\nUser's new message: ${message}`,
    },
  ];

  let anthropicRes: Response;
  try {
    anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.PLAN_CHAT_MODEL || "claude-sonnet-5-5",
        max_tokens: 1024,
        system: buildSystemPrompt(),
        messages,
        tools: [toolSchema()],
        tool_choice: { type: "tool", name: TOOL_NAME },
      }),
    });
  } catch {
    return jsonError(
      { ok: false, error: "Couldn't reach the chat planner right now. Please try again." },
      502,
      sessionId
    );
  }

  if (!anthropicRes.ok) {
    return jsonError(
      { ok: false, error: "The chat planner is having trouble right now. Please try again, or use themes or destinations." },
      502,
      sessionId
    );
  }

  const data = (await anthropicRes.json()) as { content?: { type: string; name?: string; input?: unknown }[] };
  const toolUse = (data.content ?? []).find((block) => block.type === "tool_use" && block.name === TOOL_NAME);
  if (!toolUse) {
    return jsonError(
      { ok: false, error: "Didn't get a clear answer that time — please rephrase your message." },
      502,
      sessionId
    );
  }

  const input = (toolUse.input ?? {}) as Record<string, unknown>;
  const { understood, droppedNotes } = clampUnderstood(input);
  const reply = typeof input.reply === "string" ? input.reply.slice(0, 600) : "";
  const questions = cleanStringArray(input.questions, 10, 200);
  const unmatched = [...cleanStringArray(input.unmatched, 10, 200), ...droppedNotes];

  const res = NextResponse.json<ChatApiResponse>({ ok: true, reply, understood, questions, unmatched });
  return withSessionCookie(res, sessionId);
}
