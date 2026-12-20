"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi, formatTime12h } from "@/lib/api";
import type { CustomerDetail, CustomerSummary } from "@/lib/types";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);

  useEffect(() => {
    setLoading(true);
    adminApi
      .getCustomers(query.trim() || undefined)
      .then(setCustomers)
      .catch(() => setCustomers([]))
      .finally(() => setLoading(false));
  }, [query]);

  async function openHistory(id: number) {
    try {
      const res = await adminApi.getCustomerDetail(id);
      setDetail(res);
    } catch {
      toast.error("Unable to load customer appointment history.");
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
            Customers
          </h1>
          <p className="mt-1 text-sm text-warmgrey">
            View client contact details and appointment history.
          </p>
        </div>

        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-warmgrey"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full rounded-md border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-sm"
          />
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-lg bg-stone-200" />
        ) : customers.length === 0 ? (
          <div className="rounded-lg border border-stone-200 bg-white p-10 text-center text-sm text-warmgrey">
            No customer records found.
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wider text-warmgrey">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium hidden sm:table-cell">Phone</th>
                  <th className="px-4 py-3 font-medium">Bookings</th>
                  <th className="px-4 py-3 font-medium text-right">History</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-stone-50/60">
                    <td className="px-4 py-3.5 font-medium text-charcoal">{c.fullName}</td>
                    <td className="px-4 py-3.5 text-warmgrey">{c.email}</td>
                    <td className="px-4 py-3.5 text-warmgrey hidden sm:table-cell">{c.phone}</td>
                    <td className="px-4 py-3.5">{c.totalAppointments}</td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openHistory(c.id)}
                        className="rounded border border-stone-200 px-3 py-1 text-xs font-medium text-charcoal hover:bg-stone-100"
                      >
                        View History
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {detail && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4"
        >
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-lg bg-white p-6 shadow-card">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-serif text-xl font-semibold text-charcoal">
                  {detail.customer.fullName}
                </h2>
                <p className="text-xs text-warmgrey">
                  {detail.customer.email} · {detail.customer.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded p-1 text-warmgrey hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-warmgrey">
                Appointment History
              </h3>
              {detail.appointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center justify-between rounded-md border border-stone-200 p-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-charcoal">{apt.serviceName}</p>
                    <p className="text-xs text-warmgrey">
                      {apt.appointmentDate} at {formatTime12h(apt.startTime)} ·{" "}
                      {apt.referenceCode}
                    </p>
                  </div>
                  <StatusBadge status={apt.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
