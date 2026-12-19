"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import { formatCurrency, formatTime12h, publicApi } from "@/lib/api";
import type { PublicAppointment } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { StatusBadge } from "@/components/StatusBadge";

export default function BookingConfirmationPage() {
  const params = useParams<{ reference: string }>();
  const reference = params?.reference ?? "";

  const [appointment, setAppointment] = useState<PublicAppointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reference) return;
    publicApi
      .getAppointmentByReference(reference)
      .then(setAppointment)
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Appointment not found.");
      })
      .finally(() => setLoading(false));
  }, [reference]);

  return (
    <PublicShell>
      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:py-20">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-warmgrey">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose" />
            Retrieving appointment details...
          </div>
        ) : error || !appointment ? (
          <div className="rounded-lg border border-sand bg-white p-8 text-center shadow-subtle">
            <h1 className="font-serif text-2xl font-semibold text-charcoal">
              Booking Not Found
            </h1>
            <p className="mt-2 text-sm text-warmgrey">
              {error || "We could not find an appointment with that reference code."}
            </p>
            <Link
              href="/book"
              className="mt-6 inline-block rounded-md bg-rose px-6 py-3 text-sm font-medium text-white hover:bg-rose-hover"
            >
              Book an Appointment
            </Link>
          </div>
        ) : (
          <div className="rounded-lg border border-sand bg-white p-6 shadow-subtle sm:p-10">
            <div className="text-center">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-sage-light text-sage">
                {appointment.status === "CONFIRMED" ? (
                  <CheckCircle2 className="h-6 w-6" />
                ) : (
                  <Clock className="h-6 w-6" />
                )}
              </div>
              <h1 className="mt-4 font-serif text-3xl font-semibold text-charcoal">
                {appointment.status === "CONFIRMED"
                  ? "Appointment Confirmed"
                  : "Appointment Request Received"}
              </h1>
              <p className="mt-2 text-sm text-warmgrey">
                {appointment.status === "PENDING"
                  ? "Your request is currently pending review. Our salon team will confirm your time slot shortly."
                  : appointment.status === "CONFIRMED"
                    ? "Your appointment has been confirmed by our salon team. We look forward to welcoming you."
                    : `Current appointment status: ${appointment.status.toLowerCase()}.`}
              </p>
            </div>

            <div className="mt-8 flex flex-col items-center justify-between gap-2 rounded-md border border-sand bg-beige/50 px-5 py-4 sm:flex-row">
              <div>
                <span className="text-xs uppercase tracking-wider text-warmgrey">
                  Appointment Reference
                </span>
                <p className="font-mono text-lg font-semibold text-charcoal">
                  {appointment.referenceCode}
                </p>
              </div>
              <StatusBadge status={appointment.status} />
            </div>

            <dl className="mt-6 divide-y divide-sand text-sm">
              <div className="flex justify-between py-3">
                <dt className="text-warmgrey">Service</dt>
                <dd className="font-medium text-charcoal">{appointment.serviceName}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-warmgrey">Date</dt>
                <dd className="font-medium text-charcoal">{appointment.appointmentDate}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-warmgrey">Time</dt>
                <dd className="font-medium text-charcoal">
                  {formatTime12h(appointment.startTime)} – {formatTime12h(appointment.endTime)}
                </dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-warmgrey">Starting Price</dt>
                <dd className="font-serif text-base font-semibold text-charcoal">
                  {formatCurrency(appointment.price)}
                </dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/services"
                className="rounded-md border border-sand bg-white px-6 py-3 text-center text-sm font-medium text-charcoal hover:bg-beige"
              >
                Explore More Services
              </Link>
              <Link
                href="/"
                className="rounded-md bg-rose px-6 py-3 text-center text-sm font-medium text-white hover:bg-rose-hover"
              >
                Return Home
              </Link>
            </div>
          </div>
        )}
      </section>
    </PublicShell>
  );
}
