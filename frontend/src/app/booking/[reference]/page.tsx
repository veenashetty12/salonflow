"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { Calendar, CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatTime12h, publicApi } from "@/lib/api";
import type { AvailabilityResponse, PublicAppointment } from "@/lib/types";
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
    publicApi
      .getAppointmentByReference(reference)
      .then((apt) => {
        setAppointment(apt);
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

            {canModify && showCancelPrompt && (
              <form
                onSubmit={handleCancel}
                className="mt-6 rounded-md border border-red-200 bg-red-50/60 p-4"
              >
                <label
                  htmlFor="cancel-contact"
                  className="block text-xs font-medium text-charcoal"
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
                    className="flex-1 rounded-md border border-sand bg-white px-3 py-2 text-sm text-charcoal"
                  />
                  <button
                    type="submit"
                    disabled={cancelling}
                    className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {cancelling ? "Cancelling..." : "Confirm Cancel"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCancelPrompt(false)}
                    className="rounded-md border border-sand bg-white px-3 py-2 text-sm text-warmgrey hover:bg-beige"
                  >
                    Keep
                  </button>
                </div>
              </form>
            )}

            {canModify && showReschedulePrompt && (
              <form
                onSubmit={handleReschedule}
                className="mt-6 space-y-4 rounded-md border border-sand bg-ivory/80 p-4"
              >
                <p className="text-xs font-medium text-charcoal">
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
                        className="w-full rounded-md border border-sand bg-white py-2 pl-8 pr-2 text-sm"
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
                      className="mt-1 w-full rounded-md border border-sand bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-warmgrey">Available Time Slots</label>
                  {loadingSlots ? (
                    <p className="mt-2 text-xs text-warmgrey">Loading slots...</p>
                  ) : rescheduleAvailability?.closed ? (
                    <p className="mt-2 text-xs text-amber-700">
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
                          className={`rounded border px-2 py-1.5 text-xs font-medium ${
                            rescheduleTime === slot.startTime
                              ? "border-rose bg-rose text-white"
                              : "border-sand bg-white text-charcoal hover:bg-beige"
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
                    className="rounded-md border border-sand bg-white px-3 py-2 text-xs font-medium text-warmgrey"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={rescheduling || !rescheduleTime}
                    className="rounded-md bg-rose px-4 py-2 text-xs font-medium text-white hover:bg-rose-hover disabled:opacity-50"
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
                    className="rounded-md border border-sand bg-white px-5 py-3 text-center text-sm font-medium text-charcoal hover:bg-beige"
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCancelPrompt(true)}
                    className="rounded-md border border-red-200 bg-red-50 px-5 py-3 text-center text-sm font-medium text-red-700 hover:bg-red-100"
                  >
                    Cancel Appointment
                  </button>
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
