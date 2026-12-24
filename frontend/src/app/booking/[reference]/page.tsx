"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { Calendar, CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatTime12h, publicApi } from "@/lib/api";
import type { AvailabilityResponse, PublicAppointment, SalonSettings } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { StatusBadge } from "@/components/StatusBadge";

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function BookingConfirmationPage() {
  const params = useParams<{ reference: string }>();
  const reference = params?.reference ?? "";

  const [appointment, setAppointment] = useState<PublicAppointment | null>(null);
  const [settings, setSettings] = useState<SalonSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);
  const [cancelContact, setCancelContact] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [showReschedulePrompt, setShowReschedulePrompt] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(todayIso());
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [rescheduleContact, setRescheduleContact] = useState("");
  const [rescheduleAvailability, setRescheduleAvailability] =
    useState<AvailabilityResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reference) return;
    Promise.all([
      publicApi.getAppointmentByReference(reference),
      publicApi.getSettings().catch(() => null),
    ])
      .then(([apt, s]) => {
        setAppointment(apt);
        setSettings(s);
        setRescheduleDate(apt.appointmentDate);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Appointment not found.");
      })
      .finally(() => setLoading(false));
  }, [reference]);

  useEffect(() => {
    if (!showReschedulePrompt || !appointment?.serviceId || !rescheduleDate) return;
    setLoadingSlots(true);
    setRescheduleTime("");
    publicApi
      .getAvailability(rescheduleDate, appointment.serviceId)
      .then(setRescheduleAvailability)
      .catch(() => setRescheduleAvailability(null))
      .finally(() => setLoadingSlots(false));
  }, [showReschedulePrompt, appointment?.serviceId, rescheduleDate]);

  async function handleCancel(e: React.FormEvent) {
    e.preventDefault();
    if (!appointment || cancelling || !cancelContact.trim()) return;
    setCancelling(true);
    try {
      const updated = await publicApi.cancelAppointment(
        appointment.referenceCode,
        cancelContact.trim()
      );
      setAppointment(updated);
      setShowCancelPrompt(false);
      setCancelContact("");
      toast.success("Your appointment has been cancelled.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to cancel appointment.");
    } finally {
      setCancelling(false);
    }
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!appointment || rescheduling || !rescheduleTime || !rescheduleContact.trim()) return;
    setRescheduling(true);
    try {
      const updated = await publicApi.rescheduleAppointment(appointment.referenceCode, {
        contact: rescheduleContact.trim(),
        appointmentDate: rescheduleDate,
        startTime: rescheduleTime,
      });
      setAppointment(updated);
      setShowReschedulePrompt(false);
      setRescheduleContact("");
      toast.success("Appointment rescheduled! Awaiting salon confirmation.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to reschedule appointment.");
    } finally {
      setRescheduling(false);
    }
  }

  const canModify =
    appointment?.status === "PENDING" || appointment?.status === "CONFIRMED";
  const currencyCode = settings?.currencyCode || "USD";

  return (
    <PublicShell initialSettings={settings}>
      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:py-20">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-warmgrey">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-burgundy" />
            Retrieving appointment details...
          </div>
        ) : error || !appointment ? (
          <div className="border border-sand bg-surface p-10 text-center">
            <h1 className="font-serif text-3xl text-espresso">Booking Not Found</h1>
            <p className="mt-2 text-sm text-warmgrey">
              {error || "We could not find an appointment with that reference code."}
            </p>
            <Link
              href="/book"
              className="mt-6 inline-block bg-burgundy px-7 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-surface hover:bg-burgundy-hover"
            >
              Book an Appointment
            </Link>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="border border-sand bg-surface p-6 sm:p-10"
          >
            <div className="text-center">
              <div
                className={`mx-auto inline-flex h-12 w-12 items-center justify-center border ${
                  appointment.status === "CANCELLED" || appointment.status === "REJECTED"
                    ? "border-sand bg-ivory text-warmgrey"
                    : "border-sage/30 bg-sage-light text-sage"
                }`}
              >
                {appointment.status === "CONFIRMED" ? (
                  <CheckCircle2 className="h-6 w-6" />
                ) : appointment.status === "CANCELLED" || appointment.status === "REJECTED" ? (
                  <XCircle className="h-6 w-6" />
                ) : (
                  <Clock className="h-6 w-6" />
                )}
              </div>
              <h1 className="mt-4 font-serif text-3xl text-espresso sm:text-4xl">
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

            <div className="mt-8 flex flex-col items-center justify-between gap-2 border border-sand bg-ivory px-5 py-4 sm:flex-row">
              <div>
                <span className="editorial-label text-[10px]">Appointment Reference</span>
                <p className="mt-0.5 font-mono text-lg font-medium text-espresso">
                  {appointment.referenceCode}
                </p>
              </div>
              <StatusBadge status={appointment.status} />
            </div>

            <dl className="mt-6 divide-y divide-sand text-sm">
              <div className="flex justify-between py-3.5">
                <dt className="text-warmgrey">Service</dt>
                <dd className="font-medium text-espresso">{appointment.serviceName}</dd>
              </div>
              <div className="flex justify-between py-3.5">
                <dt className="text-warmgrey">Specialist</dt>
                <dd className="font-medium text-espresso">{appointment.staffName}</dd>
              </div>
              <div className="flex justify-between py-3.5">
                <dt className="text-warmgrey">Date</dt>
                <dd className="font-medium text-espresso">{appointment.appointmentDate}</dd>
              </div>
              <div className="flex justify-between py-3.5">
                <dt className="text-warmgrey">Time</dt>
                <dd className="font-medium text-espresso">
                  {formatTime12h(appointment.startTime)} – {formatTime12h(appointment.endTime)}
                </dd>
              </div>
              <div className="flex justify-between py-3.5">
                <dt className="text-warmgrey">Starting Price</dt>
                <dd className="font-serif text-lg text-espresso">
                  {formatCurrency(appointment.price, currencyCode)}
                </dd>
              </div>
            </dl>

            {canModify && showCancelPrompt && (
              <form
                onSubmit={handleCancel}
                className="mt-6 border border-red-200 bg-red-50/70 p-4"
              >
                <label
                  htmlFor="cancel-contact"
                  className="block text-xs font-medium text-espresso"
                >
                  Enter the email address or phone number used for this booking to confirm cancellation:
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="cancel-contact"
                    type="text"
                    required
                    value={cancelContact}
                    onChange={(e) => setCancelContact(e.target.value)}
                    placeholder="you@example.com or phone number"
                    className="flex-1 border border-sand bg-surface px-3 py-2 text-sm text-espresso"
                  />
                  <button
                    type="submit"
                    disabled={cancelling}
                    className="bg-red-700 px-4 py-2 text-xs font-medium uppercase tracking-wider text-surface hover:bg-red-800 disabled:opacity-50"
                  >
                    {cancelling ? "Cancelling..." : "Confirm Cancel"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCancelPrompt(false)}
                    className="border border-sand bg-surface px-3 py-2 text-xs text-warmgrey hover:text-espresso"
                  >
                    Keep
                  </button>
                </div>
              </form>
            )}

            {canModify && showReschedulePrompt && (
              <form
                onSubmit={handleReschedule}
                className="mt-6 space-y-4 border border-sand bg-ivory p-5"
              >
                <p className="text-xs font-medium text-espresso">
                  Select a new date and time (your existing slot is updated atomically):
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-warmgrey">New Date</label>
                    <div className="relative mt-1">
                      <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warmgrey" />
                      <input
                        type="date"
                        min={todayIso()}
                        required
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        className="w-full border border-sand bg-surface py-2 pl-8 pr-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-warmgrey">Verify Email or Phone</label>
                    <input
                      type="text"
                      required
                      value={rescheduleContact}
                      onChange={(e) => setRescheduleContact(e.target.value)}
                      placeholder="you@example.com or phone"
                      className="mt-1 w-full border border-sand bg-surface px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-warmgrey">Available Time Slots</label>
                  {loadingSlots ? (
                    <p className="mt-2 text-xs text-warmgrey">Loading slots...</p>
                  ) : rescheduleAvailability?.closed ? (
                    <p className="mt-2 text-xs text-amber-800">
                      {rescheduleAvailability.closedReason || "Salon is closed on this date."}
                    </p>
                  ) : !rescheduleAvailability?.availableSlots.length ? (
                    <p className="mt-2 text-xs text-warmgrey">No open slots on this date.</p>
                  ) : (
                    <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {rescheduleAvailability.availableSlots.map((slot) => (
                        <button
                          key={slot.startTime}
                          type="button"
                          onClick={() => setRescheduleTime(slot.startTime)}
                          className={`border px-2 py-2 text-xs font-medium ${
                            rescheduleTime === slot.startTime
                              ? "border-burgundy bg-burgundy text-surface"
                              : "border-sand bg-surface text-espresso hover:border-burgundy"
                          }`}
                        >
                          {slot.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReschedulePrompt(false)}
                    className="border border-sand bg-surface px-3 py-2 text-xs font-medium text-warmgrey"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={rescheduling || !rescheduleTime}
                    className="bg-burgundy px-4 py-2 text-xs font-medium uppercase tracking-wider text-surface hover:bg-burgundy-hover disabled:opacity-50"
                  >
                    {rescheduling ? "Updating..." : "Confirm Reschedule"}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {canModify && !showCancelPrompt && !showReschedulePrompt && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowReschedulePrompt(true)}
                    className="border border-sand bg-ivory px-5 py-3 text-center text-xs font-medium uppercase tracking-[0.16em] text-espresso hover:border-espresso"
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCancelPrompt(true)}
                    className="border border-red-200 bg-red-50 px-5 py-3 text-center text-xs font-medium uppercase tracking-[0.16em] text-red-700 hover:bg-red-100"
                  >
                    Cancel Appointment
                  </button>
                </>
              )}
              <Link
                href="/"
                className="bg-burgundy px-6 py-3 text-center text-xs font-medium uppercase tracking-[0.16em] text-surface hover:bg-burgundy-hover"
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
