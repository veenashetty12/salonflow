"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { adminApi } from "@/lib/api";
import { analyticsFromDate, buildAnalytics, todayISO, type RangeDays } from "@/lib/adminAnalytics";
import type { Appointment, DashboardOverview } from "@/lib/types";
import { AdminShell } from "@/components/AdminShell";
import { AdminAnalytics } from "@/components/admin/AdminAnalytics";

export default function AdminOverviewPage() {
  const [range, setRange] = useState<RangeDays>(30);
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasLoaded = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const fromDate = analyticsFromDate(range);
    const toDate = todayISO();
    if (hasLoaded.current) setRefreshing(true);
    else setLoading(true);
    setError(null);

    Promise.all([
      adminApi.getOverview(),
      adminApi.getAppointments({ fromDate, toDate }),
      adminApi.getSettings().catch(() => null),
    ])
      .then(([nextOverview, nextAppointments, settings]) => {
        if (cancelled) return;
        setOverview(nextOverview);
        setAppointments(nextAppointments);
        if (settings?.currencyCode) setCurrency(settings.currencyCode);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load overview.");
      })
      .finally(() => {
        if (cancelled) return;
        hasLoaded.current = true;
        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [range]);

  const snapshot = useMemo(
    () => (overview ? buildAnalytics(appointments, range, overview.pendingCount) : null),
    [appointments, overview, range]
  );

  return (
    <AdminShell>
      <div className={`mx-auto max-w-7xl ${refreshing ? "opacity-80" : ""}`}>
        {loading ? (
          <div className="space-y-4">
            <div className="h-16 w-64 animate-pulse bg-beige" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-28 animate-pulse border border-sand bg-beige/70" />
              ))}
            </div>
            <div className="h-72 animate-pulse border border-sand bg-beige/70" />
          </div>
        ) : error ? (
          <div className="border border-burgundy/30 bg-rose-light p-4 text-sm text-burgundy">{error}</div>
        ) : (
          overview &&
          snapshot && (
            <AdminAnalytics
              overview={overview}
              snapshot={snapshot}
              currency={currency}
              range={range}
              onRange={setRange}
            />
          )
        )}
      </div>
    </AdminShell>
  );
}
