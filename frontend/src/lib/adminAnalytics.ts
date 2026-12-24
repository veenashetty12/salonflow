import type { Appointment, AppointmentStatus } from "./types";

export type RangeDays = 7 | 30 | 90;

const BOOKED: AppointmentStatus[] = ["CONFIRMED", "COMPLETED"];
const LOST: AppointmentStatus[] = ["CANCELLED", "REJECTED"];

const STATUS_META: { status: AppointmentStatus; label: string; color: string }[] = [
  { status: "PENDING", label: "Pending", color: "#B59A6A" },
  { status: "CONFIRMED", label: "Confirmed", color: "#632C36" },
  { status: "COMPLETED", label: "Completed", color: "#6E7864" },
  { status: "CANCELLED", label: "Cancelled", color: "#C6A29A" },
  { status: "REJECTED", label: "Rejected", color: "#82766F" },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export interface DayPoint {
  date: string;
  label: string;
  bookings: number;
  revenue: number;
}

export interface RankedItem {
  id: string;
  label: string;
  count: number;
  revenue: number;
}

export interface StatusSlice {
  status: AppointmentStatus;
  label: string;
  count: number;
  color: string;
}

export interface Change {
  direction: "up" | "down" | "flat" | "new";
  percent: number | null;
}

export interface AnalyticsSnapshot {
  range: RangeDays;
  start: string;
  end: string;
  bookings: number;
  previousBookings: number;
  bookedRevenue: number;
  previousBookedRevenue: number;
  collectedRevenue: number;
  averageTicket: number;
  cancellationRate: number;
  previousCancellationRate: number;
  series: DayPoint[];
  statuses: StatusSlice[];
  services: RankedItem[];
  staff: RankedItem[];
  weekdays: { label: string; count: number }[];
  insights: string[];
}

export function localISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return localISO(new Date());
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso.slice(0, 10)}T00:00:00`);
  date.setDate(date.getDate() + days);
  return localISO(date);
}

export function eachDate(start: string, end: string): string[] {
  const dates: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
}

export function describeChange(current: number, previous: number): Change {
  if (previous === 0) {
    return current === 0
      ? { direction: "flat", percent: 0 }
      : { direction: "new", percent: null };
  }
  const percent = ((current - previous) / previous) * 100;
  if (Math.abs(percent) < 0.5) return { direction: "flat", percent: 0 };
  return { direction: percent > 0 ? "up" : "down", percent };
}

function sumMoney(rows: Appointment[], statuses?: AppointmentStatus[]): number {
  return rows
    .filter((row) => !statuses || statuses.includes(row.status))
    .reduce((sum, row) => sum + Number(row.price || 0), 0);
}

function windowEnding(end: string, days: number) {
  return { start: addDays(end, -(days - 1)), end };
}

function shortLabel(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function bucketWeeks(days: DayPoint[]): DayPoint[] {
  const buckets: DayPoint[] = [];
  for (let i = 0; i < days.length; i += 7) {
    const slice = days.slice(i, i + 7);
    buckets.push({
      date: slice[0].date,
      label: shortLabel(slice[0].date),
      bookings: slice.reduce((sum, point) => sum + point.bookings, 0),
      revenue: slice.reduce((sum, point) => sum + point.revenue, 0),
    });
  }
  return buckets;
}

function rank(
  rows: Appointment[],
  idOf: (row: Appointment) => string,
  labelOf: (row: Appointment) => string
): RankedItem[] {
  const map = new Map<string, RankedItem>();
  for (const row of rows) {
    const id = idOf(row);
    const current = map.get(id) ?? { id, label: labelOf(row), count: 0, revenue: 0 };
    current.count += 1;
    if (BOOKED.includes(row.status)) current.revenue += Number(row.price || 0);
    map.set(id, current);
  }
  return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue || b.count - a.count);
}

function buildInsights(input: {
  range: RangeDays;
  bookings: number;
  bookedRevenue: number;
  previousBookedRevenue: number;
  cancellationRate: number;
  previousCancellationRate: number;
  services: RankedItem[];
  weekdays: { label: string; count: number }[];
  pendingCount: number;
}): string[] {
  if (input.bookings === 0) {
    const notes = [
      `No appointments were scheduled in the last ${input.range} days. Charts fill in as guests book.`,
    ];
    if (input.pendingCount > 0) {
      notes.push(
        `${input.pendingCount} request${input.pendingCount === 1 ? " is" : "s are"} still waiting for a decision.`
      );
    }
    return notes;
  }

  const notes: string[] = [];
  const revenue = describeChange(input.bookedRevenue, input.previousBookedRevenue);
  if (revenue.direction === "new") {
    notes.push("Booked revenue is new versus the previous period, which had none.");
  } else if (revenue.direction === "flat") {
    notes.push(`Booked revenue is level with the previous ${input.range} days.`);
  } else if (revenue.percent != null) {
    notes.push(
      `Booked revenue is ${revenue.direction === "up" ? "up" : "down"} ${Math.abs(revenue.percent).toFixed(0)}% versus the previous ${input.range} days.`
    );
  }

  const busiest = [...input.weekdays].sort((a, b) => b.count - a.count)[0];
  if (busiest && busiest.count > 0) {
    notes.push(`${busiest.label} is the busiest day, with ${busiest.count} appointment${busiest.count === 1 ? "" : "s"}.`);
  }

  const top = input.services[0];
  if (top && input.bookedRevenue > 0) {
    const share = Math.round((top.revenue / input.bookedRevenue) * 100);
    notes.push(`${top.label} leads the menu at ${share}% of booked revenue.`);
  }

  const cancelNow = Math.round(input.cancellationRate * 100);
  const cancelPrev = Math.round(input.previousCancellationRate * 100);
  if (cancelNow === cancelPrev) {
    notes.push(`${cancelNow}% of appointments were cancelled or rejected, same as the previous period.`);
  } else {
    notes.push(
      `${cancelNow}% of appointments were cancelled or rejected, ${cancelNow > cancelPrev ? "up" : "down"} from ${cancelPrev}%.`
    );
  }

  if (input.pendingCount > 0) {
    notes.push(
      `${input.pendingCount} request${input.pendingCount === 1 ? " is" : "s are"} still waiting. Confirming them keeps the chair from going empty.`
    );
  }

  return notes.slice(0, 4);
}

export function buildAnalytics(
  appointments: Appointment[],
  range: RangeDays,
  pendingCount = 0,
  today = todayISO()
): AnalyticsSnapshot {
  const current = windowEnding(today, range);
  const previous = windowEnding(addDays(current.start, -1), range);
  const inCurrent = appointments.filter(
    (row) => row.appointmentDate.slice(0, 10) >= current.start && row.appointmentDate.slice(0, 10) <= current.end
  );
  const inPrevious = appointments.filter(
    (row) => row.appointmentDate.slice(0, 10) >= previous.start && row.appointmentDate.slice(0, 10) <= previous.end
  );

  const bookedRevenue = sumMoney(inCurrent, BOOKED);
  const previousBookedRevenue = sumMoney(inPrevious, BOOKED);
  const collectedRevenue = sumMoney(inCurrent, ["COMPLETED"]);
  const bookedCount = inCurrent.filter((row) => BOOKED.includes(row.status)).length;
  const lost = inCurrent.filter((row) => LOST.includes(row.status)).length;
  const previousLost = inPrevious.filter((row) => LOST.includes(row.status)).length;

  const daily: DayPoint[] = eachDate(current.start, current.end).map((date) => {
    const rows = inCurrent.filter((row) => row.appointmentDate.slice(0, 10) === date);
    return {
      date,
      label: shortLabel(date),
      bookings: rows.length,
      revenue: sumMoney(rows, BOOKED),
    };
  });

  const services = rank(inCurrent, (row) => String(row.serviceId), (row) => row.serviceName);
  const staff = rank(
    inCurrent,
    (row) => String(row.staffId ?? "none"),
    (row) => row.staffName || "Unassigned"
  );
  const weekdayOrder = [1, 2, 3, 4, 5, 6, 0];
  const weekdays = weekdayOrder.map((index) => ({
    label: WEEKDAYS[index],
    count: inCurrent.filter(
      (row) => new Date(`${row.appointmentDate.slice(0, 10)}T00:00:00`).getDay() === index
    ).length,
  }));

  const cancellationRate = inCurrent.length === 0 ? 0 : lost / inCurrent.length;
  const previousCancellationRate = inPrevious.length === 0 ? 0 : previousLost / inPrevious.length;

  return {
    range,
    start: current.start,
    end: current.end,
    bookings: inCurrent.length,
    previousBookings: inPrevious.length,
    bookedRevenue,
    previousBookedRevenue,
    collectedRevenue,
    averageTicket: bookedCount === 0 ? 0 : bookedRevenue / bookedCount,
    cancellationRate,
    previousCancellationRate,
    series: range === 90 ? bucketWeeks(daily) : daily,
    statuses: STATUS_META.map((meta) => ({
      ...meta,
      count: inCurrent.filter((row) => row.status === meta.status).length,
    })),
    services: services.slice(0, 5),
    staff: staff.slice(0, 5),
    weekdays,
    insights: buildInsights({
      range,
      bookings: inCurrent.length,
      bookedRevenue,
      previousBookedRevenue,
      cancellationRate,
      previousCancellationRate,
      services,
      weekdays,
      pendingCount,
    }),
  };
}

/** Earliest appointment date the dashboard needs so the previous window can be compared. */
export function analyticsFromDate(range: RangeDays, today = todayISO()): string {
  return addDays(today, -(range * 2) + 1);
}
