"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowLeft, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CounterInput } from "@/components/ui/counter-input";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { activitiesForDestinations, getDestination, getStay, getVehicle, VEHICLES } from "@/lib/plan/data";
import { checkInOutLabel } from "@/lib/plan/format";
import { getEffectiveItinerary, type ItineraryNight } from "@/lib/plan/itinerary";
import { formatRupees, computeEstimate } from "@/lib/plan/estimate";
import {
  computeRoomCounts,
  defaultRoomPlan,
  filterStaysByBudget,
  HILL_DESTINATION_IDS,
  maxExtraBeds,
  stayNightCost,
  stayNightsOf,
  staysInDestination,
  suggestVehiclePlan,
  describeVehicleWarnings,
  vehicleHaltNightsOf,
} from "@/lib/plan/services";
import { useTripDraft } from "@/lib/plan/trip-draft";
import type { BudgetBasis, GroupComposition, RoomPlan, SharingSize, TripType, VehicleSelection } from "@/lib/plan/types";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${WEEKDAY_LABELS[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`;
}

interface NightStayEditorProps {
  night: ItineraryNight;
  dayDate: string | null;
  nextDayDate: string | null;
  group: GroupComposition;
  tripType: TripType | null;
  plan: { stayId: string | null; roomPlan: RoomPlan | null; earlyArrival: boolean };
  budgetPerHead: number | null;
  budgetBasis: BudgetBasis;
  onChange: (patch: { stayId?: string | null; roomPlan?: RoomPlan | null; earlyArrival?: boolean }) => void;
}

function NightStayEditor({ night, dayDate, nextDayDate, group, tripType, plan, budgetPerHead, budgetBasis, onChange }: NightStayEditorProps) {
  const roomPlan = plan.roomPlan ?? defaultRoomPlan(tripType);
  const roomCounts = computeRoomCounts(group, roomPlan.sharing);
  const areaName = night.areaDestinationId ? getDestination(night.areaDestinationId)?.name : null;
  const allStays = night.areaDestinationId ? staysInDestination(night.areaDestinationId) : [];
  const { fits, nearest } = filterStaysByBudget(allStays, roomPlan, group, budgetPerHead, budgetBasis);
  const shown = fits.length > 0 ? fits : nearest;
  const selectedStay = plan.stayId ? getStay(plan.stayId) : null;

  function setSharing(sharing: SharingSize) {
    onChange({ roomPlan: { ...roomPlan, sharing } });
  }

  function setExtraBeds(count: number) {
    onChange({ roomPlan: { ...roomPlan, extraBeds: count } });
  }

  const maxBeds = selectedStay ? maxExtraBeds(group, roomPlan, selectedStay) : 0;

  return (
    <div className="border-b border-navy/10 pb-8 last:border-b-0">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-text-grey">Night {night.nightIndex + 1}</span>
        {dayDate && <span className="text-sm text-text-grey tabular-nums">{formatDate(dayDate)}</span>}
        {areaName && <span className="text-sm text-navy">{areaName}</span>}
      </div>

      {selectedStay && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-text-grey">
          <Clock size={12} className="shrink-0" />
          {checkInOutLabel(dayDate, selectedStay.checkInTime, nextDayDate, selectedStay.checkOutTime)}
        </p>
      )}

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Select label="Room sharing" value={roomPlan.sharing} onChange={(e) => setSharing(e.target.value as SharingSize)}>
          <option value="double">Double</option>
          <option value="triple">Triple</option>
          <option value="quad">Quad</option>
        </Select>
        <div className="text-sm text-text-grey">
          <p className="font-semibold uppercase tracking-wide text-xs text-text-grey">Rooms needed</p>
          <p className="mt-1.5 tabular-nums">
            {roomCounts.boysRooms} boys · {roomCounts.girlsRooms} girls · {roomCounts.staffRooms} staff
          </p>
        </div>
      </div>

      {selectedStay && (
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <CounterInput label="Extra beds" value={roomPlan.extraBeds} onChange={setExtraBeds} min={0} max={maxBeds} />
          <div className="flex items-center gap-2">
            <span className="text-sm text-navy">Early arrival (freshen-up room)</span>
            <Switch checked={plan.earlyArrival} onCheckedChange={(v) => onChange({ earlyArrival: v })} label="Early arrival" />
          </div>
        </div>
      )}

      <div className="mt-4">
        {fits.length === 0 && budgetPerHead !== null && allStays.length > 0 && (
          <p className="text-sm text-orange">
            Nothing fits {formatRupees(budgetPerHead)}. Closest options:
          </p>
        )}
        {allStays.length === 0 && (
          <p className="text-sm text-text-grey">No stay options listed for this area yet.</p>
        )}
        <div className="mt-2 flex flex-col">
          {shown.map((stay) => {
            const cost = stayNightCost(stay, roomPlan, group);
            const isSelected = plan.stayId === stay.id;
            return (
              <div
                key={stay.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 py-3 last:border-b-0"
              >
                <div>
                  <p className="text-sm font-medium text-navy">{stay.name}</p>
                  <p className="text-xs text-text-grey">
                    {stay.type} · {stay.studentFriendly ? "Student friendly" : "Not student friendly"} · Estimate
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-grey">
                    <Clock size={11} className="shrink-0" />
                    {checkInOutLabel(dayDate, stay.checkInTime, nextDayDate, stay.checkOutTime)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm tabular-nums text-navy">{formatRupees(cost)}/night</span>
                  <Button
                    variant={isSelected ? "primary" : "outline"}
                    size="sm"
                    onClick={() => onChange({ stayId: stay.id, roomPlan })}
                  >
                    {isSelected ? "Selected" : "Select"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ServicesView() {
  const { draft, isHydrated, setNightStay, setVehicleSelections, setDayMeal, toggleActivity, setBudget, setExtraSeatsArranged } =
    useTripDraft();
  const itinerary = useMemo(() => getEffectiveItinerary(draft), [draft]);

  if (!isHydrated) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="h-7 w-56 animate-pulse rounded bg-navy/10" />
        <div className="mt-8 flex flex-col gap-3">
          <div className="h-24 animate-pulse rounded-xl bg-navy/5" />
          <div className="h-24 animate-pulse rounded-xl bg-navy/5" />
        </div>
      </main>
    );
  }

  if (!itinerary) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Link href="/plan/details" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
          <ArrowLeft size={15} />
          Back to details
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-navy">Stay, transport & food</h1>
        <p className="mt-4 text-base text-text-grey">
          There&apos;s nothing to plan yet — go back and add a few places first.
        </p>
      </main>
    );
  }

  const group = draft.group;
  const stayNightsList = stayNightsOf(itinerary);
  const haltNights = vehicleHaltNightsOf(itinerary).length;
  const tripDays = itinerary.days.length;

  const suggestedVehiclePlan = suggestVehiclePlan(group.total, itinerary.totalKm, tripDays, haltNights);
  const vehicleSelections = draft.services.vehicles.length > 0 ? draft.services.vehicles : suggestedVehiclePlan.selections;

  function updateVehicleCount(vehicleId: string, count: number) {
    const base = draft.services.vehicles.length > 0 ? draft.services.vehicles : suggestedVehiclePlan.selections;
    const next: VehicleSelection[] = VEHICLES.map((v) => {
      const existing = base.find((s) => s.vehicleId === v.id);
      return { vehicleId: v.id, count: v.id === vehicleId ? count : (existing?.count ?? 0) };
    });
    setVehicleSelections(next);
  }

  const totalSeats = vehicleSelections.reduce((sum, s) => {
    const v = getVehicle(s.vehicleId);
    return sum + (v ? v.seats * s.count : 0);
  }, 0);

  const visitedDestinationIds = Array.from(
    new Set(itinerary.nights.map((n) => n.areaDestinationId).filter((id): id is string => Boolean(id)))
  );
  const largeBusDestinationNames = visitedDestinationIds
    .filter((id) => HILL_DESTINATION_IDS.includes(id))
    .map((id) => getDestination(id)?.name)
    .filter((n): n is string => Boolean(n));

  const vehicleWarnings = describeVehicleWarnings(
    vehicleSelections,
    group.total,
    draft.services.extraSeatsArranged,
    largeBusDestinationNames
  );

  const dayActivities = activitiesForDestinations(visitedDestinationIds);

  const allStayNightsFilled = stayNightsList.every(
    (n) => draft.services.stays.find((s) => s.nightIndex === n.nightIndex)?.stayId
  );
  const seatsOk = totalSeats >= group.total || draft.services.extraSeatsArranged;
  const canContinue = allStayNightsFilled && seatsOk;

  const draftForEstimate = { ...draft, services: { ...draft.services, vehicles: vehicleSelections } };
  const estimate = computeEstimate(draftForEstimate, itinerary);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/plan/itinerary" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back to itinerary
      </Link>
      <h1 className="mt-4 text-2xl font-semibold text-navy">Stay, transport & food</h1>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[160px_1fr_280px] lg:gap-8">
        <nav className="hidden lg:flex lg:sticky lg:top-20 lg:h-fit lg:flex-col lg:gap-1">
          <a href="#stay" className="rounded-lg px-3 py-2 text-sm text-navy hover:bg-navy/5">Stay</a>
          <a href="#vehicle" className="rounded-lg px-3 py-2 text-sm text-navy hover:bg-navy/5">Vehicle</a>
          <a href="#food" className="rounded-lg px-3 py-2 text-sm text-navy hover:bg-navy/5">Food & activities</a>
        </nav>

        <div className="flex flex-col gap-12">
          <section id="stay">
            <h2 className="text-lg font-semibold text-navy">Stay</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
              <Input
                type="number"
                label="Budget"
                placeholder="e.g. 2000"
                value={draft.budgetPerHead ?? ""}
                onChange={(e) =>
                  setBudget(e.target.value ? Number(e.target.value) : null, draft.budgetBasis)
                }
              />
              <Select
                label="Per"
                value={draft.budgetBasis}
                onChange={(e) => setBudget(draft.budgetPerHead, e.target.value as BudgetBasis)}
              >
                <option value="perRoomNight">Room / night</option>
                <option value="perHeadNight">Head / night</option>
              </Select>
            </div>

            {stayNightsList.length === 0 ? (
              <p className="mt-6 text-sm text-text-grey">No overnight stays needed for this trip.</p>
            ) : (
              <div className="mt-6 flex flex-col">
                {stayNightsList.map((night) => {
                  const existing = draft.services.stays.find((s) => s.nightIndex === night.nightIndex);
                  const plan = existing ?? { stayId: null, roomPlan: null, earlyArrival: false };
                  const day = itinerary.days[night.nightIndex];
                  const nextDay = itinerary.days[night.nightIndex + 1];
                  return (
                    <NightStayEditor
                      key={night.nightIndex}
                      night={night}
                      dayDate={day?.date ?? null}
                      nextDayDate={nextDay?.date ?? null}
                      group={group}
                      tripType={draft.tripType}
                      plan={plan}
                      budgetPerHead={draft.budgetPerHead}
                      budgetBasis={draft.budgetBasis}
                      onChange={(patch) => setNightStay(night.nightIndex, patch)}
                    />
                  );
                })}
              </div>
            )}
          </section>

          <section id="vehicle">
            <h2 className="text-lg font-semibold text-navy">Vehicle</h2>
            <p className="mt-1 text-sm text-text-grey">
              Suggested for {group.total || 0} travellers over {tripDays} {tripDays === 1 ? "day" : "days"}.
            </p>

            <div className="mt-4 flex flex-col">
              {VEHICLES.map((vehicle) => {
                const selection = vehicleSelections.find((s) => s.vehicleId === vehicle.id);
                return (
                  <div key={vehicle.id} className="border-b border-navy/10 py-1.5 last:border-b-0">
                    <CounterInput
                      label={vehicle.name}
                      value={selection?.count ?? 0}
                      onChange={(v) => updateVehicleCount(vehicle.id, v)}
                      min={0}
                      max={5}
                    />
                    <p className="mt-1 px-1 text-xs text-text-grey tabular-nums">{vehicle.seats} seats · Estimate</p>
                  </div>
                );
              })}
            </div>

            <p className="mt-3 text-sm tabular-nums text-text-grey">
              Total seats selected: {totalSeats} of {group.total || 0}
            </p>

            {vehicleWarnings.length > 0 && (
              <div className="mt-3 flex flex-col gap-2">
                {vehicleWarnings.map((w) => (
                  <p key={w} className="text-sm text-orange">{w}</p>
                ))}
              </div>
            )}

            {totalSeats < group.total && (
              <div className="mt-3 flex items-center gap-2">
                <Switch
                  checked={draft.services.extraSeatsArranged}
                  onCheckedChange={setExtraSeatsArranged}
                  label="I will arrange extra seats myself"
                />
                <span className="text-sm text-navy">I will arrange extra seats myself</span>
              </div>
            )}
          </section>

          <section id="food">
            <h2 className="text-lg font-semibold text-navy">Food</h2>
            <div className="mt-4 flex flex-col">
              {itinerary.days.map((day) => {
                const meal = draft.services.meals.find((m) => m.dayIndex === day.dayIndex) ?? {
                  dayIndex: day.dayIndex,
                  breakfast: false,
                  lunch: true,
                  dinner: false,
                  tier: "budget" as const,
                };
                return (
                  <div key={day.dayIndex} className="flex flex-wrap items-center justify-between gap-4 border-b border-navy/10 py-3 last:border-b-0">
                    <span className="text-sm font-medium text-navy">
                      Day {day.dayIndex + 1}{day.date ? ` — ${formatDate(day.date)}` : ""}
                    </span>
                    <div className="flex flex-wrap items-center gap-4">
                      {(["breakfast", "lunch", "dinner"] as const).map((mealType) => (
                        <label key={mealType} className="flex items-center gap-1.5 text-sm text-navy capitalize">
                          <input
                            type="checkbox"
                            checked={meal[mealType]}
                            onChange={(e) => setDayMeal(day.dayIndex, { [mealType]: e.target.checked })}
                            className="h-4 w-4 rounded border-navy/30 text-navy focus:ring-navy/30"
                          />
                          {mealType}
                        </label>
                      ))}
                      <select
                        value={meal.tier}
                        onChange={(e) => setDayMeal(day.dayIndex, { tier: e.target.value as "budget" | "standard" })}
                        className="rounded-lg border border-navy/10 bg-navy/[0.03] px-2 py-1 text-sm text-navy"
                      >
                        <option value="budget">Budget</option>
                        <option value="standard">Standard</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            <h2 className="mt-8 text-lg font-semibold text-navy">Activities</h2>
            {dayActivities.length === 0 ? (
              <p className="mt-3 text-sm text-text-grey">No optional activities listed for this trip&apos;s destinations.</p>
            ) : (
              <div className="mt-4 flex flex-col">
                {dayActivities.map((activity) => (
                  <div key={activity.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 py-3 last:border-b-0">
                    <div>
                      <p className="text-sm font-medium text-navy">{activity.name}</p>
                      <p className="text-xs text-text-grey tabular-nums">
                        {formatRupees(activity.perHeadPrice)}/head · {activity.durationHours}h · Estimate
                      </p>
                    </div>
                    <Switch
                      checked={draft.services.activities.includes(activity.id)}
                      onCheckedChange={() => toggleActivity(activity.id)}
                      label={activity.name}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="hidden lg:sticky lg:top-20 lg:block lg:h-fit">
          <EstimatePanel estimate={estimate} />
        </aside>
      </div>

      <div className="mt-10 lg:hidden">
        <EstimatePanel estimate={estimate} />
      </div>

      {!canContinue && (
        <p className="mt-6 text-sm text-orange">
          {!allStayNightsFilled && "Pick a stay for every night before continuing. "}
          {!seatsOk && "Selected vehicle seats don't cover the group yet."}
        </p>
      )}

      <Link
        href={canContinue ? "/plan/estimate" : "#"}
        aria-disabled={!canContinue}
        onClick={(e) => { if (!canContinue) e.preventDefault(); }}
        className={
          canContinue
            ? "mt-4 flex w-full items-center justify-center rounded-full bg-navy px-6 py-3 text-base font-medium text-white hover:bg-navy/90"
            : "mt-4 flex w-full cursor-not-allowed items-center justify-center rounded-full bg-navy/20 px-6 py-3 text-base font-medium text-navy/50"
        }
      >
        Continue to estimate
      </Link>
    </main>
  );
}

function EstimatePanel({ estimate }: { estimate: ReturnType<typeof computeEstimate> }) {
  return (
    <div className="rounded-xl border border-navy/10 px-4 py-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-text-grey">Running estimate</p>
      <p className="mt-2 text-xl font-semibold tabular-nums text-navy">
        {formatRupees(estimate.rangeLow)} – {formatRupees(estimate.rangeHigh)}
      </p>
      {estimate.groupTotal > 0 && (
        <p className="mt-1 text-sm tabular-nums text-text-grey">
          {formatRupees(estimate.perHeadLow)} – {formatRupees(estimate.perHeadHigh)} per head
        </p>
      )}
      <div className="mt-3 flex flex-col gap-1 text-sm text-text-grey">
        <div className="flex justify-between"><span>Stay</span><span className="tabular-nums">{formatRupees(estimate.stayTotal)}</span></div>
        <div className="flex justify-between"><span>Vehicle</span><span className="tabular-nums">{formatRupees(estimate.vehicleTotal)}</span></div>
        <div className="flex justify-between"><span>Meals</span><span className="tabular-nums">{formatRupees(estimate.mealsTotal)}</span></div>
        <div className="flex justify-between"><span>Activities</span><span className="tabular-nums">{formatRupees(estimate.activitiesTotal)}</span></div>
      </div>
      <Badge variant="orange" className="mt-3 normal-case tracking-normal">Estimate</Badge>
    </div>
  );
}
