"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, formatCurrency, formatTime12h } from "@/lib/api";
import type { DashboardOverview } from "@/lib/types";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";

export default function AdminOverviewPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getOverview()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load overview."))
      .finally(() => setLoading(false));
  }, []);

  const stats = data
    ? [
        { label: "Total Appointments", value: data.totalAppointments },
        { label: "Pending Requests", value: data.pendingCount, highlight: true },
        { label: "Confirmed", value: data.confirmedCount },
        { label: "Completed", value: data.completedCount },
        { label: "Cancelled", value: data.cancelledCount },
      ]
    : [];

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
              Dashboard Overview
            </h1>
            <p className="mt-1 text-sm text-warmgrey">
              Monitor appointment requests, upcoming bookings, and salon activity.
            </p>
          </div>
          <Link
            href="/admin/appointments"
            className="inline-flex items-center justify-center rounded-md bg-rose px-4 py-2 text-sm font-medium text-white hover:bg-rose-hover"
          >
            Manage Appointments
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-lg bg-stone-200" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : (
          data && (
            <>
              {/* Summary Metrics */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {stats.map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-lg border p-5 ${
                      item.highlight
                        ? "border-rose/40 bg-rose-light/40"
                        : "border-stone-200 bg-white"
                    }`}
                  >
                    <p className="text-xs font-medium uppercase tracking-wider text-warmgrey">
                      {item.label}
                    </p>
                    <p className="mt-2 font-serif text-3xl font-semibold text-charcoal">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Upcoming & Recent */}
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-lg border border-stone-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg font-semibold text-charcoal">
                      Upcoming Appointments
                    </h2>
                    <Link
                      href="/admin/appointments"
                      className="text-xs font-medium text-rose hover:underline"
                    >
                      View all
                    </Link>
                  </div>

                  {data.upcomingAppointments.length === 0 ? (
                    <p className="mt-6 text-sm text-warmgrey">
                      No upcoming appointments scheduled.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-stone-100">
                      {data.upcomingAppointments.map((apt) => (
                        <li key={apt.id} className="flex items-center justify-between gap-4 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-charcoal">
                              {apt.customerName} · {apt.serviceName}
                            </p>
                            <p className="text-xs text-warmgrey">
                              {apt.appointmentDate} at {formatTime12h(apt.startTime)} ·{" "}
                              {apt.referenceCode}
                            </p>
                          </div>
                          <StatusBadge status={apt.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-lg border border-stone-200 bg-white p-6">
                  <h2 className="font-serif text-lg font-semibold text-charcoal">
                    Recent Booking Activity
                  </h2>

                  {data.recentActivity.length === 0 ? (
                    <p className="mt-6 text-sm text-warmgrey">
                      No booking activity recorded yet.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-stone-100">
                      {data.recentActivity.map((apt) => (
                        <li key={apt.id} className="flex items-center justify-between gap-4 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-charcoal">
                              {apt.customerName}
                            </p>
                            <p className="text-xs text-warmgrey">
                              {apt.serviceName} · {formatCurrency(apt.price)} ·{" "}
                              {apt.appointmentDate}
                            </p>
                          </div>
                          <StatusBadge status={apt.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </>
          )
        )}
      </div>
    </AdminShell>
  );
}
