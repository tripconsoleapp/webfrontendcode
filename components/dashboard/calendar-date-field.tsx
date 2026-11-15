"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/** Builds/reads the ISO "YYYY-MM-DD" string from a Date's LOCAL calendar
 *  fields (never `.toISOString()`, which converts to UTC first and can
 *  shift the date by a day depending on the browser's timezone offset —
 *  e.g. just after local midnight in a timezone west of UTC). Every date
 *  in this component is produced/consumed through these two functions so
 *  the selected day never silently shifts. */
function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayIso() {
  return toIsoDate(new Date());
}

export function addDaysIso(iso: string, days: number) {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/** One calendar month's cells — `null` for the leading blanks before the
 *  1st falls on the grid's Sunday column. */
function buildMonthGrid(year: number, monthIndex: number): (Date | null)[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const leadingBlanks = firstOfMonth.getDay();
  const cells: (Date | null)[] = Array.from({ length: leadingBlanks }, () => null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, monthIndex, day));
  return cells;
}

const MONTH_LABEL_FORMAT = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" });

interface CalendarDateFieldProps {
  /** Selected date, ISO "YYYY-MM-DD". */
  value: string;
  onChange: (iso: string) => void;
  /** Earliest selectable date, ISO — defaults to today. Anything before
   *  this is shown disabled and can't be clicked. */
  minIso?: string;
  label?: string;
  className?: string;
}

/** A compact calendar date picker: a field button showing the selected
 *  date, opening a popover with month navigation, Today/Tomorrow
 *  shortcuts, and a real day grid — in place of the bare native
 *  `<input type="date">` this replaced. Self-contained (own open state,
 *  own outside-click/Escape handling), so it drops into any form as a
 *  single field. */
export function CalendarDateField({ value, onChange, minIso, label = "Date", className }: CalendarDateFieldProps) {
  const shouldReduce = useReducedMotion();
  const min = minIso ?? todayIso();
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => parseIsoDate(value || min));
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Re-center the visible month on whichever date is selected, and pick
  // which side of the field the popover opens on, each time it opens —
  // it's absolutely positioned (so it never grows the dialog around it
  // the way normal content would), and the field can sit anywhere in the
  // modal, so without this a popover opened near the bottom of a short
  // viewport would run off the screen with no way to reach the later
  // rows. ~420px covers this popover's tallest possible month (6 rows).
  useEffect(() => {
    if (!open) return;
    setViewDate(parseIsoDate(value || min));
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const requiredHeight = 420;
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUpward(spaceBelow < requiredHeight && spaceAbove > spaceBelow);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function selectIso(iso: string) {
    if (iso < min) return;
    onChange(iso);
    setOpen(false);
  }

  function handlePopoverKeyDown(e: React.KeyboardEvent) {
    // Stops here (never reaches the parent modal's own Escape handler),
    // so Escape closes just the calendar first — reopening and changing
    // the selection afterward still works exactly the same way.
    // stopPropagation() alone isn't enough: the modal's own Escape
    // handler is a `document.addEventListener` sitting on the same
    // `document` node React's own event delegation uses, so it still
    // fires as a sibling listener unless this also calls
    // stopImmediatePropagation() on the underlying native event.
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation();
      setOpen(false);
    }
  }

  const year = viewDate.getFullYear();
  const monthIndex = viewDate.getMonth();
  const cells = buildMonthGrid(year, monthIndex);
  const minDate = parseIsoDate(min);
  const canGoPrev = year * 12 + monthIndex > minDate.getFullYear() * 12 + minDate.getMonth();

  const selectedLabel = value
    ? parseIsoDate(value).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
    : "Select a date";

  const tomorrow = addDaysIso(min, 1);

  return (
    <div ref={containerRef} onKeyDown={handlePopoverKeyDown} className={cn("relative flex flex-col", className)}>
      <span className="font-body text-[10px] font-semibold uppercase tracking-wide text-text-grey">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="mt-1 flex items-center gap-2 rounded-xl border border-navy/10 px-3 py-2.5 font-body text-sm text-navy transition-colors hover:border-navy/20 focus:border-navy/30 focus:outline-none"
      >
        <Calendar size={14} className="shrink-0 text-navy/50" />
        {selectedLabel}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Choose a travel date"
            initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: openUpward ? 6 : -6, scale: 0.98 }}
            animate={shouldReduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: openUpward ? 6 : -6, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "absolute left-0 z-20 max-h-[min(26rem,70vh)] w-72 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-[20px] border border-navy/10 bg-white p-4 shadow-xl",
              openUpward ? "bottom-full mb-2" : "top-full mt-2"
            )}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectIso(min)}
                className={cn(
                  "flex-1 rounded-xl border px-2 py-1.5 font-body text-xs font-semibold transition-colors",
                  value === min ? "border-orange bg-orange/10 text-orange" : "border-navy/10 text-navy hover:bg-navy/5"
                )}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => selectIso(tomorrow)}
                className={cn(
                  "flex-1 rounded-xl border px-2 py-1.5 font-body text-xs font-semibold transition-colors",
                  value === tomorrow ? "border-orange bg-orange/10 text-orange" : "border-navy/10 text-navy hover:bg-navy/5"
                )}
              >
                Tomorrow
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setViewDate(new Date(year, monthIndex - 1, 1))}
                disabled={!canGoPrev}
                aria-label="Previous month"
                className="flex h-7 w-7 items-center justify-center rounded-xl text-navy transition-colors hover:bg-navy/5 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="font-body text-sm font-semibold text-navy">{MONTH_LABEL_FORMAT.format(viewDate)}</span>
              <button
                type="button"
                onClick={() => setViewDate(new Date(year, monthIndex + 1, 1))}
                aria-label="Next month"
                className="flex h-7 w-7 items-center justify-center rounded-xl text-navy transition-colors hover:bg-navy/5"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
              {WEEKDAY_LABELS.map((wd) => (
                <span key={wd} className="font-body text-[10px] font-semibold uppercase tracking-wide text-text-grey/70">
                  {wd}
                </span>
              ))}

              {cells.map((cellDate, i) => {
                if (!cellDate) return <span key={`blank-${i}`} />;
                const iso = toIsoDate(cellDate);
                const isPast = iso < min;
                const isSelected = iso === value;
                const isToday = iso === min;

                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={isPast}
                    onClick={() => selectIso(iso)}
                    aria-current={isToday ? "date" : undefined}
                    aria-selected={isSelected}
                    className={cn(
                      "relative mx-auto flex h-9 w-9 items-center justify-center rounded-full font-body text-sm transition-colors",
                      isPast && "cursor-not-allowed text-navy/20",
                      !isPast && !isSelected && "text-navy hover:bg-navy/5",
                      !isPast && isToday && !isSelected && "font-semibold ring-1 ring-inset ring-navy/30",
                      isSelected && "bg-orange font-semibold text-white"
                    )}
                  >
                    {cellDate.getDate()}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
