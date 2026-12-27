"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Send, Undo2, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CounterInput } from "@/components/ui/counter-input";
import { Select } from "@/components/ui/select";
import { KERALA_LOCATIONS } from "@/lib/kerala-locations";
import { getPlace } from "@/lib/plan/data";
import {
  CHAT_EXAMPLE_MESSAGES,
  CHAT_MESSAGE_MAX_CHARS,
  EMPTY_UNDERSTOOD,
  isUnderstoodEmpty,
  type ChatApiResponse,
  type ChatTurn,
  type ChatUnderstood,
} from "@/lib/plan/chat";
import { useTripDraft } from "@/lib/plan/trip-draft";
import { TRIP_TYPE_LABELS, type TripType } from "@/lib/plan/types";

const TRIP_TYPES: TripType[] = ["school", "college", "corporate", "pilgrimage", "family"];

function NotAvailable() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <p className="text-lg font-semibold text-navy">Chat planner — coming soon</p>
      <p className="mt-2 text-base text-text-grey">Use themes or destinations to plan your trip for now.</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/plan?mode=theme" className={buttonVariants({ variant: "outline" })}>
          Browse by theme
        </Link>
        <Link href="/plan?mode=destination" className={buttonVariants({ variant: "outline" })}>
          Browse by destination
        </Link>
      </div>
    </main>
  );
}

function Checking() {
  return (
    <main className="flex min-h-[50vh] items-center justify-center px-4 py-20">
      <p className="flex items-center gap-2 text-sm text-text-grey">
        <Loader2 size={16} className="animate-spin" />
        Checking chat planner…
      </p>
    </main>
  );
}

function ChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    setTripType,
    setEntryMode,
    setRoughDays,
    addPlace,
    setStartDate,
    setEndDate,
    setGroup,
    setStartLocation,
    setBudget,
  } = useTripDraft();

  const [available, setAvailable] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [understood, setUnderstood] = useState<ChatUnderstood>(EMPTY_UNDERSTOOD);
  const [understoodHistory, setUnderstoodHistory] = useState<ChatUnderstood[]>([]);
  const [questions, setQuestions] = useState<string[]>([]);
  const [unmatched, setUnmatched] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sentSeedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/plan/chat")
      .then((r) => r.json())
      .then((d) => setAvailable(Boolean(d.available)))
      .catch(() => setAvailable(false));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (sentSeedRef.current || available !== true) return;
    const seed = searchParams.get("m");
    if (seed) {
      sentSeedRef.current = true;
      void sendMessage(seed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [available]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    if (trimmed.length > CHAT_MESSAGE_MAX_CHARS) {
      setError(`Keep messages under ${CHAT_MESSAGE_MAX_CHARS} characters.`);
      return;
    }
    setError(null);
    setLoading(true);
    const history = messages;
    setMessages((m) => [...m, { role: "user", text: trimmed }]);
    setInput("");

    try {
      const res = await fetch("/api/plan/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: trimmed, history, understood }),
      });
      const data: ChatApiResponse = await res.json();
      if (!data.ok) {
        if (data.unavailable) setAvailable(false);
        setError(data.error);
        return;
      }
      setUnderstoodHistory((h) => [...h, understood]);
      setUnderstood(data.understood);
      setQuestions(data.questions);
      setUnmatched(data.unmatched);
      setMessages((m) => [...m, { role: "assistant", text: data.reply }]);
    } catch {
      setError("Couldn't reach the chat planner. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  }

  function undoLast() {
    setUnderstoodHistory((h) => {
      if (h.length === 0) return h;
      setUnderstood(h[h.length - 1]);
      return h.slice(0, -1);
    });
  }

  function removePlace(placeId: string) {
    setUnderstood((u) => ({ ...u, placeIds: u.placeIds.filter((id) => id !== placeId) }));
  }

  function usePlan() {
    if (understood.tripType) setTripType(understood.tripType);
    setEntryMode("chat");
    for (const id of understood.placeIds) addPlace(id);
    if (understood.roughDays !== null) setRoughDays(understood.roughDays);
    if (understood.startDate) setStartDate(understood.startDate);
    if (understood.endDate) setEndDate(understood.endDate);
    const g = understood.group;
    if (g.boys !== null || g.girls !== null || g.staff !== null) {
      setGroup({ boys: g.boys ?? 0, girls: g.girls ?? 0, staff: g.staff ?? 0 });
    }
    if (understood.startCityId) {
      const city = KERALA_LOCATIONS.find((c) => c.id === understood.startCityId);
      if (city) setStartLocation(city.name);
    }
    if (understood.budgetPerHead !== null) setBudget(understood.budgetPerHead, "perHeadNight");
    router.push("/plan/cart");
  }

  if (available === null) return <Checking />;
  if (available === false) return <NotAvailable />;

  const places = understood.placeIds.map((id) => getPlace(id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const group = understood.group;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/plan" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back to plan
      </Link>

      <h1 className="mt-4 text-2xl font-semibold text-navy">Tell us what you want</h1>
      <p className="mt-1 text-text-grey">
        Describe the trip in your own words — English, Malayalam, or Manglish all work.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        {/* Conversation */}
        <div className="flex flex-col">
          <div ref={scrollRef} className="flex max-h-[55vh] min-h-[220px] flex-col gap-4 overflow-y-auto pr-1">
            {messages.length === 0 && (
              <div className="flex flex-col gap-3 border border-navy/10 px-4 py-4">
                <p className="text-sm text-text-grey">Try one of these, or write your own below.</p>
                <div className="flex flex-col gap-2">
                  {CHAT_EXAMPLE_MESSAGES.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => void sendMessage(example)}
                      className="rounded-xl border border-navy/15 px-4 py-2.5 text-left text-sm text-navy transition-colors hover:border-navy hover:bg-navy/5"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "ml-auto max-w-[85%] rounded-xl bg-navy/5 px-4 py-2.5 text-sm text-navy"
                    : "max-w-[85%] border-l-2 border-mint py-0.5 pl-3 text-sm text-text-dark"
                }
              >
                {m.text}
              </div>
            ))}

            {loading && (
              <p className="flex items-center gap-2 border-l-2 border-mint py-0.5 pl-3 text-sm text-text-grey">
                <Loader2 size={14} className="animate-spin" />
                Thinking…
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-1.5">
            <label htmlFor="chat-message" className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
              Message
            </label>
            <div className="flex items-end gap-2">
              <textarea
                id="chat-message"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                maxLength={CHAT_MESSAGE_MAX_CHARS}
                placeholder="3 days, 40 students, Munnar, ₹1500 per head"
                className="w-full resize-none rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3 font-body text-text-dark placeholder:text-text-grey/60 focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy text-white transition-colors hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={16} />
              </button>
            </div>
            <p className="text-xs text-text-grey tabular-nums">
              {input.length}/{CHAT_MESSAGE_MAX_CHARS}
            </p>
          </form>
        </div>

        {/* What I understood */}
        <div className="flex flex-col gap-5 border border-navy/10 px-5 py-5">
          <h2 className="text-base font-semibold text-navy">What I understood</h2>

          {isUnderstoodEmpty(understood) && (
            <p className="text-sm text-text-grey">Nothing yet — tell us about your trip and we&apos;ll fill this in.</p>
          )}

          <Select
            label="Trip type"
            value={understood.tripType ?? ""}
            onChange={(e) =>
              setUnderstood((u) => ({ ...u, tripType: (e.target.value || null) as TripType | null }))
            }
          >
            <option value="">Not set</option>
            {TRIP_TYPES.map((t) => (
              <option key={t} value={t}>
                {TRIP_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>

          <div>
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Places</p>
            {places.length === 0 ? (
              <p className="mt-2 text-sm text-text-grey">No places yet.</p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {places.map((p) => (
                  <span
                    key={p.id}
                    className="flex items-center gap-1.5 rounded-full border border-navy/15 py-1 pl-3 pr-1.5 text-sm text-navy"
                  >
                    {p.name}
                    <button
                      type="button"
                      onClick={() => removePlace(p.id)}
                      aria-label={`Remove ${p.name}`}
                      className="flex h-5 w-5 items-center justify-center rounded-full text-text-grey hover:bg-navy/10 hover:text-navy"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Days</span>
              <input
                type="number"
                min={1}
                max={60}
                value={understood.roughDays ?? ""}
                onChange={(e) =>
                  setUnderstood((u) => ({ ...u, roughDays: e.target.value ? Number(e.target.value) : null }))
                }
                className="w-full rounded-xl border border-navy/10 bg-navy/[0.03] px-3 py-2.5 font-body text-text-dark focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                Budget/head
              </span>
              <input
                type="number"
                min={0}
                value={understood.budgetPerHead ?? ""}
                onChange={(e) =>
                  setUnderstood((u) => ({ ...u, budgetPerHead: e.target.value ? Number(e.target.value) : null }))
                }
                className="w-full rounded-xl border border-navy/10 bg-navy/[0.03] px-3 py-2.5 font-body text-text-dark focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
              />
            </label>
          </div>
          {understood.budgetPerHead !== null && <p className="-mt-3 text-xs text-text-grey">Estimate — not a partner rate.</p>}

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                Start date
              </span>
              <input
                type="date"
                value={understood.startDate ?? ""}
                onChange={(e) => setUnderstood((u) => ({ ...u, startDate: e.target.value || null }))}
                className="w-full rounded-xl border border-navy/10 bg-navy/[0.03] px-3 py-2.5 font-body text-text-dark focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">End date</span>
              <input
                type="date"
                value={understood.endDate ?? ""}
                onChange={(e) => setUnderstood((u) => ({ ...u, endDate: e.target.value || null }))}
                className="w-full rounded-xl border border-navy/10 bg-navy/[0.03] px-3 py-2.5 font-body text-text-dark focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Group size</p>
            <CounterInput
              label="Boys"
              value={group.boys ?? 0}
              onChange={(v) => setUnderstood((u) => ({ ...u, group: { ...u.group, boys: v, total: v + (u.group.girls ?? 0) + (u.group.staff ?? 0) } }))}
            />
            <CounterInput
              label="Girls"
              value={group.girls ?? 0}
              onChange={(v) => setUnderstood((u) => ({ ...u, group: { ...u.group, girls: v, total: (u.group.boys ?? 0) + v + (u.group.staff ?? 0) } }))}
            />
            <CounterInput
              label="Staff"
              value={group.staff ?? 0}
              onChange={(v) => setUnderstood((u) => ({ ...u, group: { ...u.group, staff: v, total: (u.group.boys ?? 0) + (u.group.girls ?? 0) + v } }))}
            />
            <p className="text-sm text-text-grey tabular-nums">Total: {group.total ?? 0}</p>
          </div>

          <Select
            label="Start city"
            value={understood.startCityId ?? ""}
            onChange={(e) => setUnderstood((u) => ({ ...u, startCityId: e.target.value || null }))}
          >
            <option value="">Not set</option>
            {KERALA_LOCATIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          {questions.length > 0 && (
            <div className="border-l-2 border-orange pl-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-grey">Still need to know</p>
              <ul className="mt-1.5 flex flex-col gap-1 text-sm text-text-dark">
                {questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          {unmatched.length > 0 && (
            <div className="border-l-2 border-navy/20 pl-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-grey">Not found in our places yet</p>
              <ul className="mt-1.5 flex flex-col gap-1 text-sm text-text-dark">
                {unmatched.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-1 flex flex-col gap-2">
            <button
              type="button"
              onClick={usePlan}
              disabled={isUnderstoodEmpty(understood)}
              className={buttonVariants({ variant: "accent", className: "disabled:cursor-not-allowed" })}
            >
              Use this plan
            </button>
            <button
              type="button"
              onClick={undoLast}
              disabled={understoodHistory.length === 0}
              className={buttonVariants({ variant: "outline", className: "flex items-center justify-center gap-1.5 disabled:cursor-not-allowed" })}
            >
              <Undo2 size={14} />
              Undo last change
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

export function ChatView() {
  return (
    <Suspense fallback={null}>
      <ChatContent />
    </Suspense>
  );
}
