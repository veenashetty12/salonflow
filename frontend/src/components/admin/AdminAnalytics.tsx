"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatCurrency, formatTime12h } from "@/lib/api";
import type { AnalyticsSnapshot, Change, DayPoint, RangeDays, RankedItem } from "@/lib/adminAnalytics";
import { describeChange } from "@/lib/adminAnalytics";
import type { Appointment, DashboardOverview } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

const RANGES: RangeDays[] = [7, 30, 90];

function ChangeChip({
  change,
  invert = false,
}: {
  change: Change;
  invert?: boolean;
}) {
  const good =
    change.direction === "flat" || change.direction === "new"
      ? "neutral"
      : invert
        ? change.direction === "down"
          ? "good"
          : "bad"
        : change.direction === "up"
          ? "good"
          : "bad";
  const tone =
    good === "good"
      ? "text-sage"
      : good === "bad"
        ? "text-burgundy"
        : "text-warmgrey";
  const Icon =
    change.direction === "up" ? ArrowUpRight : change.direction === "down" ? ArrowDownRight : Minus;
  const label =
    change.direction === "new"
      ? "New"
      : change.direction === "flat"
        ? "Flat"
        : `${Math.abs(change.percent ?? 0).toFixed(0)}%`;

  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${tone}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
      <span className="sr-only"> versus the previous period</span>
    </span>
  );
}

function Kpi({
  label,
  value,
  detail,
  change,
  invert,
}: {
  label: string;
  value: string;
  detail: string;
  change?: Change;
  invert?: boolean;
}) {
  return (
    <article className="border border-sand bg-surface p-5">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-warmgrey">{label}</p>
      <p className="mt-3 font-serif text-3xl text-espresso">{value}</p>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-warmgrey">
        <span>{detail}</span>
        {change && <ChangeChip change={change} invert={invert} />}
      </div>
    </article>
  );
}

function BookingChart({ points, currency }: { points: DayPoint[]; currency: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...points.map((point) => point.bookings), 1);
  const selected = active != null ? points[active] : null;

  return (
    <div>
      <div className="mb-3 flex h-5 items-baseline justify-between text-xs text-warmgrey">
        <span>{selected ? selected.label : "Hover a bar"}</span>
        {selected && (
          <span>
            {selected.bookings} booked · {formatCurrency(selected.revenue, currency)}
          </span>
        )}
      </div>
      <div className="flex h-44 items-end gap-1" role="img" aria-label="Appointments by day">
        {points.map((point, index) => {
          const height = point.bookings === 0 ? 2 : Math.max(8, (point.bookings / max) * 100);
          const on = active === index;
          return (
            <button
              key={point.date}
              type="button"
              className="group flex h-full min-w-0 flex-1 items-end"
              aria-label={`${point.label}: ${point.bookings} appointments, ${formatCurrency(point.revenue, currency)} booked`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
            >
              <span
                className={`block w-full transition-colors ${
                  point.bookings === 0 ? "bg-sand" : on ? "bg-burgundy" : "bg-burgundy/75 group-hover:bg-burgundy"
                }`}
                style={{ height: `${height}%` }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] uppercase tracking-wider text-warmgrey">
        <span>{points[0]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
    </div>
  );
}

function StatusDonut({ slices }: { slices: AnalyticsSnapshot["statuses"] }) {
  const total = slices.reduce((sum, slice) => sum + slice.count, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0" role="img" aria-label="Appointment status mix">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#ECE4D8" strokeWidth="12" />
        {total > 0 &&
          slices.map((slice) => {
            const length = (slice.count / total) * circumference;
            const circle = (
              <circle
                key={slice.status}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="12"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 60 60)"
              />
            );
            offset += length;
            return circle;
          })}
        <text x="60" y="58" textAnchor="middle" className="fill-espresso font-serif text-[18px]">
          {total}
        </text>
        <text x="60" y="74" textAnchor="middle" className="fill-[#82766F] text-[8px] uppercase tracking-wider">
          visits
        </text>
      </svg>
      <ul className="w-full space-y-2">
        {slices.map((slice) => (
          <li key={slice.status} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-espresso">
              <span className="h-2 w-2" style={{ backgroundColor: slice.color }} aria-hidden="true" />
              {slice.label}
            </span>
            <span className="text-warmgrey">
              {slice.count}
              {total > 0 ? ` · ${Math.round((slice.count / total) * 100)}%` : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RankBars({ items, currency, empty }: { items: RankedItem[]; currency: string; empty: string }) {
  if (items.length === 0) {
    return <p className="text-sm text-warmgrey">{empty}</p>;
  }
  const byCount = items.every((item) => item.revenue === 0);
  const max = Math.max(...items.map((item) => (byCount ? item.count : item.revenue)), 1);
  return (
    <ul className="space-y-4">
      {items.map((item) => {
        const value = byCount ? item.count : item.revenue;
        return (
          <li key={item.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-espresso">{item.label}</span>
              <span className="shrink-0 text-warmgrey">
                {formatCurrency(item.revenue, currency)} · {item.count}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 bg-beige">
              <div className="h-full bg-gold" style={{ width: `${Math.max(4, (value / max) * 100)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function WeekdayBars({ days }: { days: AnalyticsSnapshot["weekdays"] }) {
  const max = Math.max(...days.map((day) => day.count), 1);
  return (
    <div className="flex h-36 items-end gap-2" role="img" aria-label="Appointments by weekday">
      {days.map((day) => (
        <div key={day.label} className="flex h-full flex-1 flex-col justify-end gap-2">
          <div className="flex flex-1 items-end">
            <div
              className="w-full bg-espresso/80"
              style={{ height: `${day.count === 0 ? 2 : Math.max(8, (day.count / max) * 100)}%` }}
              title={`${day.label}: ${day.count}`}
            />
          </div>
          <span className="text-center text-[10px] uppercase tracking-wider text-warmgrey">{day.label}</span>
        </div>
      ))}
    </div>
  );
}

export function AdminAnalytics({
  overview,
  snapshot,
  currency,
  range,
  onRange,
}: {
  overview: DashboardOverview;
  snapshot: AnalyticsSnapshot;
  currency: string;
  range: RangeDays;
  onRange: (range: RangeDays) => void;
}) {
  const revenueChange = describeChange(snapshot.bookedRevenue, snapshot.previousBookedRevenue);
  const bookingChange = describeChange(snapshot.bookings, snapshot.previousBookings);
  const cancelChange = describeChange(snapshot.cancellationRate, snapshot.previousCancellationRate);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-gold">Studio analysis</p>
          <h1 className="mt-1 font-serif text-3xl text-espresso sm:text-4xl">Dashboard</h1>
          <p className="mt-2 max-w-xl text-sm text-warmgrey">
            Revenue, demand, and cancellations for {snapshot.start} to {snapshot.end}, compared with the previous{" "}
            {range} days. Booked revenue counts confirmed and completed visits.
          </p>
        </div>
        <div className="flex border border-sand bg-surface p-1" role="group" aria-label="Analysis window">
          {RANGES.map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={range === days}
              onClick={() => onRange(days)}
              className={`px-3 py-2 text-[11px] font-medium uppercase tracking-[0.14em] ${
                range === days ? "bg-burgundy text-surface" : "text-warmgrey hover:text-espresso"
              }`}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>

      {overview.pendingCount > 0 && (
        <Link
          href="/admin/appointments"
          className="flex items-center justify-between gap-4 border border-gold/50 bg-ivory px-5 py-4 text-sm text-espresso hover:border-burgundy"
        >
          <span>
            <span className="font-medium">{overview.pendingCount} pending request{overview.pendingCount === 1 ? "" : "s"}</span>
            <span className="text-warmgrey"> need a decision before those times go stale.</span>
          </span>
          <span className="shrink-0 text-[11px] font-medium uppercase tracking-[0.16em] text-burgundy">
            Review
          </span>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Booked revenue"
          value={formatCurrency(snapshot.bookedRevenue, currency)}
          detail={`${formatCurrency(snapshot.collectedRevenue, currency)} collected`}
          change={revenueChange}
        />
        <Kpi
          label="Appointments"
          value={String(snapshot.bookings)}
          detail={`${snapshot.previousBookings} in the previous window`}
          change={bookingChange}
        />
        <Kpi
          label="Average ticket"
          value={formatCurrency(snapshot.averageTicket, currency)}
          detail="Confirmed and completed"
        />
        <Kpi
          label="Cancel rate"
          value={`${Math.round(snapshot.cancellationRate * 100)}%`}
          detail="Cancelled or rejected"
          change={cancelChange}
          invert
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-5">
        {[
          ["All-time", overview.totalAppointments],
          ["Pending", overview.pendingCount],
          ["Confirmed", overview.confirmedCount],
          ["Completed", overview.completedCount],
          ["Cancelled", overview.cancelledCount + overview.rejectedCount],
        ].map(([label, value]) => (
          <div key={String(label)} className="border border-sand/80 bg-surface/70 px-4 py-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-warmgrey">{label}</p>
            <p className="mt-1 font-serif text-xl text-espresso">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="border border-sand bg-surface p-5 lg:col-span-3">
          <h2 className="font-serif text-xl text-espresso">Demand</h2>
          <p className="mt-1 text-xs text-warmgrey">
            {range === 90 ? "Appointments per week" : "Appointments per day"} on the schedule.
          </p>
          <div className="mt-4">
            <BookingChart points={snapshot.series} currency={currency} />
          </div>
        </section>
        <section className="border border-sand bg-surface p-5 lg:col-span-2">
          <h2 className="font-serif text-xl text-espresso">Status mix</h2>
          <p className="mt-1 text-xs text-warmgrey">Share of visits in this window.</p>
          <div className="mt-5">
            <StatusDonut slices={snapshot.statuses} />
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="border border-sand bg-surface p-5">
          <h2 className="font-serif text-xl text-espresso">Rituals</h2>
          <p className="mb-5 mt-1 text-xs text-warmgrey">Top services by booked revenue.</p>
          <RankBars items={snapshot.services} currency={currency} empty="No paid visits in this window." />
        </section>
        <section className="border border-sand bg-surface p-5">
          <h2 className="font-serif text-xl text-espresso">Artists</h2>
          <p className="mb-5 mt-1 text-xs text-warmgrey">Booked revenue by specialist.</p>
          <RankBars items={snapshot.staff} currency={currency} empty="No artist activity in this window." />
        </section>
        <section className="border border-sand bg-surface p-5">
          <h2 className="font-serif text-xl text-espresso">Weekday rhythm</h2>
          <p className="mb-5 mt-1 text-xs text-warmgrey">Where the chair fills up.</p>
          <WeekdayBars days={snapshot.weekdays} />
        </section>
      </div>

      <section className="border border-sand bg-espresso px-5 py-6 text-surface">
        <h2 className="font-serif text-xl">What this means</h2>
        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-surface/85">
          {snapshot.insights.map((insight) => (
            <li key={insight}>{insight}</li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <AppointmentList
          title="Upcoming"
          empty="No upcoming appointments scheduled."
          rows={overview.upcomingAppointments}
          currency={currency}
        />
        <AppointmentList
          title="Recent activity"
          empty="No booking activity recorded yet."
          rows={overview.recentActivity}
          currency={currency}
        />
      </div>
    </div>
  );
}

function AppointmentList({
  title,
  empty,
  rows,
  currency,
}: {
  title: string;
  empty: string;
  rows: Appointment[];
  currency: string;
}) {
  return (
    <section className="border border-sand bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-xl text-espresso">{title}</h2>
        <Link
          href="/admin/appointments"
          className="text-[11px] font-medium uppercase tracking-[0.16em] text-burgundy hover:text-espresso"
        >
          View all
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-warmgrey">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-sand">
          {rows.map((apt) => (
            <li key={apt.id} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm text-espresso">
                  {apt.customerName} · {apt.serviceName}
                </p>
                <p className="text-xs text-warmgrey">
                  {apt.appointmentDate} at {formatTime12h(apt.startTime)} · {formatCurrency(apt.price, currency)}
                </p>
              </div>
              <StatusBadge status={apt.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
