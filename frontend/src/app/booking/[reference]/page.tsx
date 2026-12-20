"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatTime12h, publicApi } from "@/lib/api";
import type { PublicAppointment } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { StatusBadge } from "@/components/StatusBadge";

export default function BookingConfirmationPage() {
  const params = useParams<{ reference: string }>();
  const reference = params?.reference ?? "";

  const [appointment, setAppointment] = useState<PublicAppointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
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

  async function handleCancel() {
    if (!appointment || cancelling) return;
    setCancelling(true);
    try {
      const updated = await publicApi.cancelAppointment(appointment.referenceCode);
      setAppointment(updated);
      toast.success("Your appointment has been cancelled.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to cancel appointment.");
    } finally {
      setCancelling(false);
    }
  }

  const canCancel =
    appointment?.status === "PENDING" || appointment?.status === "CONFIRMED";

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
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="rounded-lg border border-sand bg-white p-6 shadow-subtle sm:p-10"
          >
            <div className="text-center">
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.3, type: "spring", stiffness: 220 }}
                className={`mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full ${
                  appointment.status === "CANCELLED" || appointment.status === "REJECTED"
                    ? "bg-stone-100 text-warmgrey"
                    : "bg-sage-light text-sage"
                }`}
              >
                {appointment.status === "CONFIRMED" ? (
                  <CheckCircle2 className="h-6 w-6" />
                ) : appointment.status === "CANCELLED" || appointment.status === "REJECTED" ? (
                  <XCircle className="h-6 w-6" />
                ) : (
                  <Clock className="h-6 w-6" />
                )}
              </motion.div>
              <h1 className="mt-4 font-serif text-3xl font-semibold text-charcoal">
                {appointment.status === "CONFIRMED"
                  ? "Appointment Confirmed"
                  : appointment.status === "CANCELLED"
                    ? "Appointment Cancelled"
                    : "Appointment Request Received"}
              </h1>
              <p className="mt-2 text-sm text-warmgrey">
                {appointment.status === "PENDING"
                  ? "Your request is currently pending review. Our salon team will confirm your time slot shortly."
                  : appointment.status === "CONFIRMED"
                    ? "Your appointment has been confirmed by our salon team. We look forward to welcoming you."
                    : appointment.status === "CANCELLED"
                      ? "This appointment has been cancelled and the time slot has been released."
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
                <dt className="text-warmgrey">Specialist</dt>
                <dd className="font-medium text-charcoal">{appointment.staffName}</dd>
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
              {canCancel && (
                <>
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={handleCancel}
                    className="rounded-md border border-red-200 bg-red-50 px-5 py-3 text-center text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    {cancelling ? "Cancelling..." : "Cancel Appointment"}
                  </button>
                  <Link
                    href="/book"
                    className="rounded-md border border-sand bg-white px-5 py-3 text-center text-sm font-medium text-charcoal hover:bg-beige"
                  >
                    Reschedule (New Time)
                  </Link>
                </>
              )}
              <Link
                href="/"
                className="rounded-md bg-rose px-6 py-3 text-center text-sm font-medium text-white hover:bg-rose-hover"
              >
                Return Home
              </Link>
            </div>
          </motion.div>
        )}
      </section>
    </PublicShell>
  );
}
