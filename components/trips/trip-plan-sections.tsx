/**
 * The full plan of a submitted trip: every service the organizer chose on
 * the website (transport, stays and rooms, meals and dishes, activities)
 * and the day-by-day itinerary, with the prices they saw. Shown to the
 * admin who reviews it and to the organizer. The website stores each choice
 * in the trip service's metadata.
 */
import { BedDouble, Bus, CalendarDays, Compass, Utensils } from "lucide-react";

type Meta = Record<string, unknown>;
export interface TripServiceRow {
  id: string;
  serviceType: string;
  quantity: number | null;
  metadata: Meta | null;
}
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const list = (v: unknown): Meta[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Meta[]) : []);
const day = (iso: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "");
const MEAL_ORDER: Record<string, number> = { breakfast: 0, lunch: 1, dinner: 2 };

/** What the organizer saw as this service's price on the website. */
function serviceTotal(s: TripServiceRow): number {
  const m = s.metadata ?? {};
  if (s.serviceType === "VEHICLE") return num(m.price) * (s.quantity ?? 1);
  if (s.serviceType === "ACTIVITY") return list(m.activities).reduce((sum, a) => sum + num(a.total), 0);
  if (s.serviceType === "DESTINATION") return 0; // the itinerary repeats the other services' prices
  return num(m.total);
}

function Section({ icon: Icon, title, total, children }: { icon: typeof Bus; title: string; total?: number; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-navy/10 p-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 font-heading text-sm font-semibold uppercase tracking-wide text-navy">
          <Icon size={16} /> {title}
        </h4>
        {total !== undefined && <span className="font-body text-sm font-semibold text-navy">{inr(total)}</span>}
      </div>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </section>
  );
}

const Line = ({ left, right, sub }: { left: string; right?: string; sub?: string }) => (
  <div className="flex items-start justify-between gap-3">
    <div>
      <p className="font-body text-sm text-navy">{left}</p>
      {sub && <p className="font-body text-xs text-text-grey">{sub}</p>}
    </div>
    {right && <span className="shrink-0 font-body text-sm text-navy">{right}</span>}
  </div>
);

/** The trip's total at the prices shown on the website. */
export function planTotal(services: TripServiceRow[]): number {
  return services.reduce((t, s) => t + serviceTotal(s), 0);
}

export function TripPlanSections({ services }: { services: TripServiceRow[] }) {
  const of = (type: string) => services.filter((s) => s.serviceType === type);
  const vehicles = of("VEHICLE");
  const stays = of("HOTEL");
  const meals = of("RESTAURANT").sort((a, b) => {
    const am = a.metadata ?? {};
    const bm = b.metadata ?? {};
    return num(am.dayIndex) - num(bm.dayIndex) || (MEAL_ORDER[str(am.mealType)] ?? 9) - (MEAL_ORDER[str(bm.mealType)] ?? 9);
  });
  const activities = of("ACTIVITY");
  const itineraryDays = list((of("DESTINATION")[0]?.metadata?.itinerary as Meta | undefined)?.days);
  const sum = (rows: TripServiceRow[]) => rows.reduce((t, s) => t + serviceTotal(s), 0);

  return (
    <div className="flex flex-col gap-4">
      {vehicles.length > 0 && (
        <Section icon={Bus} title="Transport" total={sum(vehicles)}>
          {vehicles.map((s) => {
            const m = s.metadata ?? {};
            return (
              <Line
                key={s.id}
                left={`${s.quantity ?? 1} × ${str(m.name) || "Vehicle"}${m.ac ? " (AC)" : ""}`}
                sub={[str(m.provider), m.capacity ? `${num(m.capacity)} seats` : "", str(m.source) === "ksrtc" ? "KSRTC" : "", m.routeKm ? `${num(m.routeKm)} km round trip` : ""].filter(Boolean).join(" · ")}
                right={inr(serviceTotal(s))}
              />
            );
          })}
        </Section>
      )}

      {stays.length > 0 && (
        <Section icon={BedDouble} title="Stay" total={sum(stays)}>
          {stays.map((s) => {
            const m = s.metadata ?? {};
            return (
              <div key={s.id} className="flex flex-col gap-1">
                <Line
                  left={`${str(m.hotelName) || "Hotel"}${str(m.propertyType) ? ` · ${str(m.propertyType)}` : ""}`}
                  sub={[str(m.destinationName), str(m.location), m.checkIn ? `${day(str(m.checkIn))} → ${day(str(m.checkOut))} · ${num(m.nights)} nights` : ""].filter(Boolean).join(" · ")}
                  right={inr(serviceTotal(s))}
                />
                {list(m.rooms).map((r, i) => (
                  <p key={i} className="pl-3 font-body text-xs text-text-grey">
                    {num(r.quantity)} × {str(r.roomName)} (sleeps {num(r.capacity)}) · {inr(num(r.pricePerNight))}/night
                  </p>
                ))}
              </div>
            );
          })}
        </Section>
      )}

      {meals.length > 0 && (
        <Section icon={Utensils} title="Meals" total={sum(meals)}>
          {meals.map((s) => {
            const m = s.metadata ?? {};
            const r = (m.restaurant as Meta | undefined) ?? {};
            const items = list(m.selections).map((x) => `${str(x.itemName)} × ${num(x.quantity)}`);
            return (
              <Line
                key={s.id}
                left={`Day ${num(m.dayIndex)} ${str(m.mealType)} · ${str(r.name) || "Restaurant"}`}
                sub={[str(r.cuisine), str(r.location), s.quantity ? `${s.quantity} people` : "", items.join(", ")].filter(Boolean).join(" · ")}
                right={inr(serviceTotal(s))}
              />
            );
          })}
        </Section>
      )}

      {activities.length > 0 && (
        <Section icon={Compass} title="Activities" total={sum(activities)}>
          {activities.flatMap((s) =>
            list(s.metadata?.activities).map((a, i) => (
              <Line
                key={`${s.id}-${i}`}
                left={`${str(a.name)} · ${str(s.metadata?.destinationName)}`}
                sub={[day(str(a.date)), a.startTime ? `${str(a.startTime)}–${str(a.endTime)}` : "", `${num(a.participants)} people`].filter(Boolean).join(" · ")}
                right={inr(num(a.total))}
              />
            ))
          )}
        </Section>
      )}

      {itineraryDays.length > 0 && (
        <Section icon={CalendarDays} title="Day-by-day itinerary">
          {itineraryDays.map((d, i) => (
            <div key={i}>
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                Day {i + 1} · {day(str(d.date))}
              </p>
              <ul className="mt-1 flex flex-col gap-1">
                {list(d.blocks)
                  .sort((x, y) => str(x.startTime).localeCompare(str(y.startTime)))
                  .map((b, j) => (
                  <li key={j} className="flex gap-3 font-body text-sm text-navy">
                    <span className="w-24 shrink-0 text-text-grey">
                      {str(b.startTime)}
                      {b.endTime ? `–${str(b.endTime)}` : ""}
                    </span>
                    <span>
                      {str(b.title)}
                      {str(b.subtitle) ? <span className="text-text-grey"> · {str(b.subtitle)}</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Section>
      )}

      {services.length === 0 && <p className="font-body text-sm text-text-grey">This trip has no services yet.</p>}
    </div>
  );
}
