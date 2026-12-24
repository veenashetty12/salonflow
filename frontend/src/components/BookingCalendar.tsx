"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { SalonSettings } from "@/lib/types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_INDEX_TO_NAME = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function BookingCalendar({
  value,
  onChange,
  settings,
}: {
  value: string;
  onChange: (isoDate: string) => void;
  settings: SalonSettings | null;
}) {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const initialAnchor = useMemo(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m] = value.split("-").map(Number);
      return new Date(y, m - 1, 1);
    }
    return new Date(today.getFullYear(), today.getMonth(), 1);
  }, [value, today]);

  const [viewMonth, setViewMonth] = useState<Date>(initialAnchor);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday-first grid offset (0 = Mon ... 6 = Sun)
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;

  const canGoPrev =
    year > today.getFullYear() ||
    (year === today.getFullYear() && month > today.getMonth());

  function isDisabled(day: number): { disabled: boolean; reason?: string } {
    const candidate = new Date(year, month, day);
    if (candidate < today) {
      return { disabled: true, reason: "Past date" };
    }
    const iso = toIsoDate(year, month, day);
    if (settings?.holidays?.includes(iso)) {
      return { disabled: true, reason: "Salon holiday" };
    }
    const dayName = DAY_INDEX_TO_NAME[candidate.getDay()];
    const hours = settings?.openingHours?.[dayName];
    if (hours?.closed) {
      return { disabled: true, reason: "Salon closed" };
    }
    return { disabled: false };
  }

  const monthLabel = viewMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="border border-sand bg-surface p-5 sm:p-6">
      <div className="flex items-center justify-between border-b border-sand pb-4">
        <h3 className="font-serif text-2xl text-espresso">{monthLabel}</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => setViewMonth(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className="inline-flex h-9 w-9 items-center justify-center border border-sand bg-ivory text-espresso hover:border-espresso disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMonth(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className="inline-flex h-9 w-9 items-center justify-center border border-sand bg-ivory text-espresso hover:border-espresso"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1.5 text-[11px] font-medium uppercase tracking-wider text-warmgrey">
            {day}
          </div>
        ))}

        {Array.from({ length: firstDayOffset }).map((_, i) => (
          <div key={`empty-${i}`} aria-hidden="true" />
        ))}

        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
          const iso = toIsoDate(year, month, day);
          const selected = value === iso;
          const isToday =
            year === today.getFullYear() &&
            month === today.getMonth() &&
            day === today.getDate();
          const { disabled, reason } = isDisabled(day);

          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              title={reason}
              onClick={() => onChange(iso)}
              aria-pressed={selected}
              aria-label={`${iso}${reason ? ` (${reason})` : ""}`}
              className={`flex h-11 items-center justify-center border text-sm transition-colors ${
                selected
                  ? "border-burgundy bg-burgundy font-medium text-surface"
                  : disabled
                    ? "cursor-not-allowed border-transparent bg-transparent text-warmgrey/40 line-through"
                    : isToday
                      ? "border-gold bg-ivory font-medium text-espresso hover:border-burgundy"
                      : "border-sand/70 bg-ivory/60 text-espresso hover:border-burgundy hover:bg-rose-light/40"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-sand pt-3 text-[11px] text-warmgrey">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 border border-burgundy bg-burgundy" /> Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 border border-gold bg-ivory" /> Today
        </span>
        <span>Closed days &amp; holidays are unavailable</span>
      </div>
    </div>
  );
}
