"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Clock, GripVertical, Home, Hotel, Moon, Plus, Trash2 } from "lucide-react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { getDestination, getPlaces } from "@/lib/plan/data";
import { addDaysIso, dayLoadHours, getManualItinerary } from "@/lib/plan/itinerary";
import { getPlaceImage, THEME_VISUALS } from "@/lib/plan/images";
import { FallbackVisual } from "@/components/plan/fallback-visual";
import { dailyDrivingCapHours, legsFor } from "@/lib/plan/route";
import { useTripDraft } from "@/lib/plan/trip-draft";
import type { ManualItinerary, NightType, Place, TripDraft } from "@/lib/plan/types";

/** Mirrors lib/plan/itinerary.ts's own OVERNIGHT_LEG_HOURS constant — kept
 *  in sync manually, matching this codebase's convention (see that file's
 *  header comment) of duplicating small constants over cross-file coupling
 *  for a value this page needs to recompute live, ahead of persistence. */
const OVERNIGHT_LEG_HOURS = 8;

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${WEEKDAY_LABELS[d.getDay()]}, ${MONTH_LABELS[d.getMonth()]} ${d.getDate()}`;
}

const NIGHT_OPTIONS: { value: NightType; label: string; icon: typeof Hotel }[] = [
  { value: "stay", label: "Stay", icon: Hotel },
  { value: "overnight", label: "Overnight travel", icon: Moon },
  { value: "home", label: "Home", icon: Home },
];

const UNSCHEDULED = "unscheduled";

function dayContainerId(i: number): string {
  return `day-${i}`;
}

interface ContainerOption {
  value: string;
  label: string;
}

function findContainer(containers: Record<string, string[]>, id: string): string | undefined {
  if (id in containers) return id;
  return Object.keys(containers).find((key) => containers[key].includes(id));
}

function PlaceRow({
  id,
  place,
  visitHours,
  driveFromPrevious,
  currentContainerId,
  options,
  onMoveTo,
}: {
  id: string;
  place: Place;
  visitHours: number;
  driveFromPrevious: number | null;
  currentContainerId: string;
  options: ContainerOption[];
  onMoveTo: (target: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const imageUrl = getPlaceImage(place.id);
  const visual = THEME_VISUALS[place.themes[0]];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2.5 rounded-xl border border-navy/10 bg-white p-2.5",
        isDragging && "opacity-40"
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Drag ${place.name} to reorder or move it to another day`}
        className="touch-none shrink-0 cursor-grab text-text-grey hover:text-navy active:cursor-grabbing"
      >
        <GripVertical size={16} />
      </button>

      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
        {imageUrl ? (
          <Image src={imageUrl} alt="" fill sizes="40px" className="object-cover" />
        ) : (
          <FallbackVisual icon={visual.icon} tintBg={visual.tintBg} tintFg={visual.tintFg} className="h-full w-full" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-navy">{place.name}</p>
        <p className="flex items-center gap-1 text-xs text-text-grey tabular-nums">
          <Clock size={11} className="shrink-0" />
          {visitHours}h visit
          {driveFromPrevious !== null && ` · ${driveFromPrevious.toFixed(1)}h drive from previous`}
        </p>
      </div>

      <select
        aria-label={`Move ${place.name} to a different day`}
        value={currentContainerId}
        onChange={(e) => onMoveTo(e.target.value)}
        className="shrink-0 rounded-lg border border-navy/15 bg-white px-1.5 py-1.5 text-xs text-navy"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function DroppableColumn({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={cn("flex min-h-[72px] flex-col gap-2 rounded-xl p-2 transition-colors", isOver && "bg-navy/5", className)}
    >
      {children}
    </div>
  );
}

type ItineraryEditorProps = {
  draft: TripDraft;
  setRoughDays: (days: number) => void;
  setManualItinerary: (next: ManualItinerary) => void;
};

// Only mounted by ItineraryView once isHydrated is true, so the lazy
// useState initializers below read the real persisted draft, never the
// SSR-safe EMPTY_DRAFT placeholder (see lib/plan/trip-draft.tsx's
// isHydrated doc comment) — no seeding effect/flash to worry about here.
function ItineraryEditor({ draft, setRoughDays, setManualItinerary }: ItineraryEditorProps) {
  const placeMap = useMemo(() => new Map(getPlaces(draft.cart).map((p) => [p.id, p])), [draft.cart]);

  const [seed] = useState<ManualItinerary>(() => getManualItinerary(draft));
  const [days, setDays] = useState<string[][]>(() => seed.days.map((d) => d.placeIds));
  const [unscheduled, setUnscheduled] = useState<string[]>(() => seed.unscheduled);
  const [nightTypeOverrides, setNightTypeOverrides] = useState<(NightType | null)[]>(() => seed.nightTypeOverrides);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const containers = useMemo(() => {
    const map: Record<string, string[]> = { [UNSCHEDULED]: unscheduled };
    days.forEach((ids, i) => {
      map[dayContainerId(i)] = ids;
    });
    return map;
  }, [days, unscheduled]);

  const dayPlaces = useMemo(
    () => days.map((ids) => ids.map((id) => placeMap.get(id)).filter((p): p is Place => Boolean(p))),
    [days, placeMap]
  );
  const flattened = useMemo(() => dayPlaces.flat(), [dayPlaces]);
  const legs = useMemo(() => legsFor(flattened), [flattened]);
  const dayStart = useMemo(() => {
    const arr: number[] = [];
    let running = 0;
    for (const ps of dayPlaces) {
      arr.push(running);
      running += ps.length;
    }
    return arr;
  }, [dayPlaces]);

  function autoNightType(i: number): NightType {
    const ps = dayPlaces[i];
    if (ps.length === 0) return "home";
    const globalIndex = dayStart[i] + ps.length - 1;
    const leg = legs[globalIndex];
    return leg && leg.driveHours >= OVERNIGHT_LEG_HOURS ? "overnight" : "stay";
  }

  const cap = dailyDrivingCapHours(draft.tripType);
  const containerOptions: ContainerOption[] = [
    ...days.map((_, i) => ({ value: dayContainerId(i), label: `Day ${i + 1}` })),
    { value: UNSCHEDULED, label: "Unscheduled" },
  ];

  function persist(nextDays: string[][], nextUnscheduled: string[], nextOverrides: (NightType | null)[]) {
    setManualItinerary({
      days: nextDays.map((placeIds) => ({ placeIds })),
      unscheduled: nextUnscheduled,
      nightTypeOverrides: nextOverrides,
    });
  }

  function applyContainers(next: Record<string, string[]>, persistNow: boolean) {
    const nextDays = days.map((_, i) => next[dayContainerId(i)] ?? []);
    const nextUnscheduled = next[UNSCHEDULED] ?? [];
    setDays(nextDays);
    setUnscheduled(nextUnscheduled);
    if (persistNow) persist(nextDays, nextUnscheduled, nightTypeOverrides);
  }

  function moveTo(placeId: string, target: string) {
    const from = findContainer(containers, placeId);
    if (!from || from === target) return;
    const next = { ...containers };
    next[from] = next[from].filter((id) => id !== placeId);
    next[target] = [...next[target], placeId];
    applyContainers(next, true);
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const activeId = active.id as string;
    const overId = over.id as string;
    if (activeId === overId) return;

    const activeContainer = findContainer(containers, activeId);
    const overContainer = findContainer(containers, overId);
    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    const activeItems = containers[activeContainer];
    const overItems = containers[overContainer];
    const overIndex = overItems.indexOf(overId);
    const insertIndex = overIndex >= 0 ? overIndex : overItems.length;

    const next = {
      ...containers,
      [activeContainer]: activeItems.filter((id) => id !== activeId),
      [overContainer]: [...overItems.slice(0, insertIndex), activeId, ...overItems.slice(insertIndex)],
    };
    applyContainers(next, false);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) {
      persist(days, unscheduled, nightTypeOverrides);
      return;
    }
    const activeId = active.id as string;
    const overId = over.id as string;
    const activeContainer = findContainer(containers, activeId);
    const overContainer = findContainer(containers, overId);
    if (!activeContainer || !overContainer) {
      persist(days, unscheduled, nightTypeOverrides);
      return;
    }

    if (activeContainer === overContainer && activeId !== overId) {
      const items = containers[activeContainer];
      const oldIndex = items.indexOf(activeId);
      const newIndex = items.indexOf(overId);
      if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
        const next = { ...containers, [activeContainer]: arrayMove(items, oldIndex, newIndex) };
        applyContainers(next, true);
        return;
      }
    }
    persist(days, unscheduled, nightTypeOverrides);
  }

  function setNightType(nightIndex: number, type: NightType) {
    const next = [...nightTypeOverrides];
    next[nightIndex] = type;
    setNightTypeOverrides(next);
    persist(days, unscheduled, next);
  }

  function addDay() {
    const nextDays = [...days, []];
    const nextOverrides = [...nightTypeOverrides, null];
    setDays(nextDays);
    setNightTypeOverrides(nextOverrides);
    setRoughDays(nextDays.length);
    persist(nextDays, unscheduled, nextOverrides);
  }

  function removeDay() {
    if (days.length <= 1) return;
    const removed = days[days.length - 1];
    const nextDays = days.slice(0, -1);
    const nextUnscheduled = [...unscheduled, ...removed];
    const nextOverrides = nightTypeOverrides.slice(0, -1);
    setDays(nextDays);
    setUnscheduled(nextUnscheduled);
    setNightTypeOverrides(nextOverrides);
    setRoughDays(nextDays.length);
    persist(nextDays, nextUnscheduled, nextOverrides);
  }

  if (draft.cart.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Link href="/plan/details" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
          <ArrowLeft size={15} />
          Back to details
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-navy">Itinerary</h1>
        <p className="mt-4 text-base text-text-grey">
          There&apos;s nothing to plan yet — go back and add a few places first.
        </p>
      </main>
    );
  }

  const emptyDays = dayPlaces.filter((ps) => ps.length === 0).length;
  const canContinue = emptyDays === 0 && unscheduled.length === 0;
  const activePlace = activeId ? placeMap.get(activeId) : null;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/plan/details" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back to details
      </Link>

      <h1 className="mt-4 text-2xl font-semibold text-navy">Itinerary</h1>
      <p className="mt-2 max-w-prose text-base text-text-grey">
        Drag places between days, reorder within a day, or use the dropdown on a place to move it. Set what
        each night is for — stay, overnight travel, or home.
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="mt-8 flex flex-col gap-6">
          {days.map((placeIds, i) => {
            const date = draft.startDate ? addDaysIso(draft.startDate, i) : null;
            const ps = dayPlaces[i];
            const { visitHours, driveHours } = dayLoadHours({ dayIndex: i, date, places: ps }, legs, dayStart[i]);
            const totalHours = visitHours + driveHours;
            const overCap = totalHours > cap;
            const barWidth = Math.min(100, (totalHours / cap) * 100);
            const night = i < days.length - 1 ? nightTypeOverrides[i] ?? autoNightType(i) : null;
            const areaDestinationId = ps.length > 0 ? ps[ps.length - 1].destinationId : null;

            return (
              <div key={dayContainerId(i)}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-grey">
                      Day {i + 1}
                    </span>
                    {date && <span className="text-sm text-text-grey tabular-nums">{formatDate(date)}</span>}
                  </div>
                  <span className="text-xs tabular-nums text-text-grey">
                    {totalHours.toFixed(1)}h / {cap}h cap
                  </span>
                </div>

                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-navy/10">
                  <div
                    className={cn("h-full rounded-full", overCap ? "bg-orange" : "bg-navy")}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                {overCap && (
                  <p className="mt-1 text-xs text-orange">
                    This day is over the {cap}h driving + visiting cap — still fine, just a long day.
                  </p>
                )}

                <SortableContext items={placeIds} strategy={verticalListSortingStrategy}>
                  <DroppableColumn id={dayContainerId(i)} className="mt-2">
                    {ps.length === 0 && (
                      <p className="px-2 py-2 text-sm text-text-grey">No places yet — drag one here.</p>
                    )}
                    {placeIds.map((id, p) => {
                      const place = placeMap.get(id);
                      if (!place) return null;
                      const globalIndex = dayStart[i] + p;
                      const driveFromPrevious = globalIndex > 0 ? legs[globalIndex - 1]?.driveHours ?? null : null;
                      return (
                        <PlaceRow
                          key={id}
                          id={id}
                          place={place}
                          visitHours={place.visitHours}
                          driveFromPrevious={driveFromPrevious}
                          currentContainerId={dayContainerId(i)}
                          options={containerOptions}
                          onMoveTo={(target) => moveTo(id, target)}
                        />
                      );
                    })}
                  </DroppableColumn>
                </SortableContext>

                {night && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-navy/[0.03] px-3 py-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-grey">
                      Night {i + 1}
                    </span>
                    {areaDestinationId && (
                      <span className="text-xs text-text-grey">{getDestination(areaDestinationId)?.name}</span>
                    )}
                    <div className="ml-auto flex overflow-hidden rounded-full border border-navy/15">
                      {NIGHT_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        const selected = night === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setNightType(i, opt.value)}
                            aria-pressed={selected}
                            className={cn(
                              "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors",
                              selected ? "bg-navy text-white" : "bg-white text-navy hover:bg-navy/5"
                            )}
                          >
                            <Icon size={12} />
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={addDay}
              className="flex items-center gap-1.5 rounded-full border border-navy/15 px-4 py-2 text-sm font-medium text-navy hover:bg-navy/5"
            >
              <Plus size={14} />
              Add day
            </button>
            <button
              type="button"
              onClick={removeDay}
              disabled={days.length <= 1}
              className="flex items-center gap-1.5 rounded-full border border-navy/15 px-4 py-2 text-sm font-medium text-navy hover:bg-navy/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={14} />
              Remove day
            </button>
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-text-grey">Unscheduled</span>
              <Badge variant={unscheduled.length > 0 ? "orange" : "navy-outline"} className="normal-case tracking-normal">
                {unscheduled.length}
              </Badge>
            </div>
            <SortableContext items={unscheduled} strategy={verticalListSortingStrategy}>
              <DroppableColumn id={UNSCHEDULED} className="mt-2 border border-dashed border-navy/20">
                {unscheduled.length === 0 && (
                  <p className="px-2 py-2 text-sm text-text-grey">Nothing unscheduled.</p>
                )}
                {unscheduled.map((id) => {
                  const place = placeMap.get(id);
                  if (!place) return null;
                  return (
                    <PlaceRow
                      key={id}
                      id={id}
                      place={place}
                      visitHours={place.visitHours}
                      driveFromPrevious={null}
                      currentContainerId={UNSCHEDULED}
                      options={containerOptions}
                      onMoveTo={(target) => moveTo(id, target)}
                    />
                  );
                })}
              </DroppableColumn>
            </SortableContext>
          </div>
        </div>

        <DragOverlay>
          {activePlace ? (
            <div className="flex items-center gap-2 rounded-xl border border-navy bg-white px-3 py-2 shadow-lg">
              <GripVertical size={16} className="text-navy" />
              <span className="text-sm font-medium text-navy">{activePlace.name}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {!canContinue && (
        <p className="mt-6 text-sm text-orange">
          {emptyDays > 0 && `${emptyDays} ${emptyDays === 1 ? "day has" : "days have"} no places yet. `}
          {unscheduled.length > 0 && `${unscheduled.length} ${unscheduled.length === 1 ? "place is" : "places are"} still unscheduled.`}
        </p>
      )}

      <Link
        href={canContinue ? "/plan/services" : "#"}
        aria-disabled={!canContinue}
        onClick={(e) => { if (!canContinue) e.preventDefault(); }}
        className={
          canContinue
            ? "mt-4 flex w-full items-center justify-center rounded-full bg-navy px-6 py-3 text-base font-medium text-white hover:bg-navy/90"
            : "mt-4 flex w-full cursor-not-allowed items-center justify-center rounded-full bg-navy/20 px-6 py-3 text-base font-medium text-navy/50"
        }
      >
        Continue to stays & transport
      </Link>
    </main>
  );
}

export function ItineraryView() {
  const { draft, isHydrated, setRoughDays, setManualItinerary } = useTripDraft();

  if (!isHydrated) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <div className="h-5 w-32 animate-pulse rounded bg-navy/10" />
        <div className="mt-4 h-8 w-40 animate-pulse rounded bg-navy/10" />
        <div className="mt-8 flex flex-col gap-3">
          <div className="h-24 animate-pulse rounded-xl bg-navy/5" />
          <div className="h-16 animate-pulse rounded-xl bg-navy/5" />
          <div className="h-16 animate-pulse rounded-xl bg-navy/5" />
        </div>
      </main>
    );
  }

  return <ItineraryEditor draft={draft} setRoughDays={setRoughDays} setManualItinerary={setManualItinerary} />;
}
