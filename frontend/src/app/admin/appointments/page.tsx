"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi, formatCurrency, formatTime12h } from "@/lib/api";
import type { Appointment, AppointmentStatus } from "@/lib/types";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";

const STATUS_OPTIONS: Array<{ value: AppointmentStatus | ""; label: string }> = [
  { value: "", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "">("");
  const [fromDate, setFromDate] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadAppointments = useCallback(() => {
    setLoading(true);
    setError(null);
    adminApi
      .getAppointments({
        status: statusFilter,
        fromDate: fromDate || undefined,
        q: query.trim() || undefined,
      })
      .then(setAppointments)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load appointments."))
      .finally(() => setLoading(false));
  }, [statusFilter, fromDate, query]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  async function handleStatusChange(id: number, newStatus: AppointmentStatus) {
    setUpdatingId(id);
    try {
      const updated = await adminApi.updateAppointmentStatus(id, newStatus);
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
      if (selected?.id === id) setSelected(updated);
      toast.success(`Appointment marked as ${newStatus.toLowerCase()}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to update status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
            Appointments
          </h1>
          <p className="mt-1 text-sm text-warmgrey">
            Review incoming booking requests and update appointment statuses.
          </p>
        </div>

        {/* Filters */}
        <div className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-warmgrey"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reference, customer, or service..."
              className="w-full rounded-md border border-stone-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as AppointmentStatus | "")}
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Filter from date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        {loading ? (
          <div className="h-64 animate-pulse rounded-lg bg-stone-200" />
        ) : error ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : appointments.length === 0 ? (
          <div className="rounded-lg border border-stone-200 bg-white p-10 text-center text-sm text-warmgrey">
            No appointments match your current filters.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-hidden rounded-lg border border-stone-200 bg-white md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wider text-warmgrey">
                  <tr>
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Service</th>
                    <th className="px-4 py-3 font-medium">Date &amp; Time</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {appointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-stone-50/60">
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold">
                        {apt.referenceCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-charcoal">{apt.customerName}</p>
                        <p className="text-xs text-warmgrey">{apt.customerEmail}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-charcoal">{apt.serviceName}</p>
                        <p className="text-xs text-warmgrey">
                          {apt.staffName} · {formatCurrency(apt.price)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-charcoal">
                        <p>{apt.appointmentDate}</p>
                        <p className="text-xs text-warmgrey">{formatTime12h(apt.startTime)}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={apt.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelected(apt)}
                            className="rounded border border-stone-200 px-2.5 py-1 text-xs font-medium text-charcoal hover:bg-stone-100"
                          >
                            View
                          </button>
                          {apt.status === "PENDING" && (
                            <>
                              <button
                                type="button"
                                disabled={updatingId === apt.id}
                                onClick={() => handleStatusChange(apt.id, "CONFIRMED")}
                                className="rounded bg-sage px-2.5 py-1 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={updatingId === apt.id}
                                onClick={() => handleStatusChange(apt.id, "REJECTED")}
                                className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {apt.status === "CONFIRMED" && (
                            <>
                              <button
                                type="button"
                                disabled={updatingId === apt.id}
                                onClick={() => handleStatusChange(apt.id, "COMPLETED")}
                                className="rounded bg-charcoal px-2.5 py-1 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                disabled={updatingId === apt.id}
                                onClick={() => handleStatusChange(apt.id, "CANCELLED")}
                                className="rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-warmgrey hover:bg-stone-100 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {appointments.map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-lg border border-stone-200 bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-semibold text-warmgrey">
                        {apt.referenceCode}
                      </p>
                      <p className="font-medium text-charcoal">{apt.customerName}</p>
                    </div>
                    <StatusBadge status={apt.status} />
                  </div>
                  <div className="text-xs text-warmgrey">
                    <p className="text-sm text-charcoal">{apt.serviceName}</p>
                    <p className="mt-0.5">
                      {apt.appointmentDate} · {formatTime12h(apt.startTime)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelected(apt)}
                      className="rounded border border-stone-200 px-3 py-1.5 text-xs font-medium"
                    >
                      Details
                    </button>
                    {apt.status === "PENDING" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(apt.id, "CONFIRMED")}
                          className="rounded bg-sage px-3 py-1.5 text-xs font-medium text-white"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(apt.id, "REJECTED")}
                          className="rounded border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {apt.status === "CONFIRMED" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(apt.id, "COMPLETED")}
                        className="rounded bg-charcoal px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Appointment Detail Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-warmgrey">{selected.referenceCode}</p>
                <h2 className="font-serif text-xl font-semibold text-charcoal">
                  {selected.serviceName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="rounded p-1 text-warmgrey hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-5 divide-y divide-stone-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-warmgrey">Status</dt>
                <dd>
                  <StatusBadge status={selected.status} />
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-warmgrey">Date &amp; Time</dt>
                <dd className="font-medium">
                  {selected.appointmentDate} · {formatTime12h(selected.startTime)} –{" "}
                  {formatTime12h(selected.endTime)}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-warmgrey">Customer</dt>
                <dd className="text-right">
                  <span className="font-medium">{selected.customerName}</span>
                  <span className="block text-xs text-warmgrey">{selected.customerEmail}</span>
                  <span className="block text-xs text-warmgrey">{selected.customerPhone}</span>
                </dd>
              </div>
              {selected.notes && (
                <div className="py-2.5">
                  <dt className="text-warmgrey">Notes</dt>
                  <dd className="mt-1 text-charcoal">{selected.notes}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
