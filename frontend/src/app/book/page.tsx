"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, Check, Clock, AlertCircle, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { ApiError, formatCurrency, formatTime12h, publicApi } from "@/lib/api";
import type { AvailabilityResponse, SalonService, SalonSettings, StaffMember } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";

const STEPS = [
  "Select Service",
  "Select Date",
  "Select Time",
  "Your Details",
  "Review & Confirm",
];

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function BookingFlowContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedId = Number(searchParams.get("serviceId") || 0);

  const [step, setStep] = useState(1);
  const [services, setServices] = useState<SalonService[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [settings, setSettings] = useState<SalonSettings | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso());
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [idempotencyKey] = useState<string>(() => generateIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      publicApi.getServices(),
      publicApi.getSettings().catch(() => null),
    ])
      .then(([svcs, s]) => {
        setServices(svcs);
        setSettings(s);
        if (preselectedId && svcs.some((item) => item.id === preselectedId)) {
          setSelectedServiceId(preselectedId);
          setStep(2);
        }
      })
      .catch((err) => {
        setCatalogError(err instanceof Error ? err.message : "Failed to load booking catalog.");
      })
      .finally(() => setLoadingCatalog(false));
  }, [preselectedId]);

  useEffect(() => {
    if (!selectedServiceId) return;
    setSelectedStaffId(null);
    publicApi
      .getStaff(selectedServiceId)
      .then(setStaff)
      .catch(() => setStaff([]));
  }, [selectedServiceId]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  const selectedStaff = useMemo(
    () => staff.find((st) => st.id === selectedStaffId) ?? null,
    [staff, selectedStaffId]
  );

  useEffect(() => {
    if (!selectedServiceId || !selectedDate) return;
    setLoadingSlots(true);
    setSlotsError(null);
    setSelectedTime("");

    publicApi
      .getAvailability(selectedDate, selectedServiceId, selectedStaffId)
      .then((res) => setAvailability(res))
      .catch((err) => {
        setAvailability(null);
        setSlotsError(err instanceof Error ? err.message : "Unable to load time slots.");
      })
      .finally(() => setLoadingSlots(false));
  }, [selectedServiceId, selectedStaffId, selectedDate]);

  function validateCustomerStep(): boolean {
    const errors: Record<string, string> = {};
    if (!fullName.trim()) errors.fullName = "Please enter your full name.";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    if (!phone.trim() || !/^[+0-9()\s-]{7,25}$/.test(phone.trim())) {
      errors.phone = "Please enter a valid phone number.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit() {
    if (!selectedService || !selectedDate || !selectedTime || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const created = await publicApi.createAppointment({
        serviceId: selectedService.id,
        staffId: selectedStaffId,
        appointmentDate: selectedDate,
        startTime: selectedTime,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        notes: notes.trim() || undefined,
        idempotencyKey,
      });
      toast.success("Appointment request submitted!");
      router.push(`/booking/${encodeURIComponent(created.referenceCode)}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        toast.error(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setSubmitError("Unable to submit your appointment request. Please try again.");
        toast.error("Unable to submit your appointment request.");
      }
      setSubmitting(false);
    }
  }

  const holidayNote =
    settings?.holidays?.includes(selectedDate)
      ? "This date is marked as a salon holiday."
      : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="text-center">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
          Reservations
        </span>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
          Book an Appointment
        </h1>
        <p className="mt-2 text-sm text-warmgrey sm:text-base">
          Choose your treatment, preferred specialist, and available time slot in five simple steps.
        </p>
      </div>

      {/* Stepper with animated progress bar */}
      <nav aria-label="Booking progress" className="mt-8">
        <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-sand/70">
          <motion.div
            className="h-full bg-rose"
            initial={false}
            animate={{ width: `${(step / STEPS.length) * 100}%` }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        </div>
        <ol className="grid grid-cols-5 gap-2">
          {STEPS.map((label, idx) => {
            const num = idx + 1;
            const current = step === num;
            const completed = step > num;
            return (
              <li key={label} className="flex flex-col items-center text-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium transition-colors ${
                    completed
                      ? "border-sage bg-sage text-white"
                      : current
                        ? "border-rose bg-rose text-white"
                        : "border-sand bg-white text-warmgrey"
                  }`}
                >
                  {completed ? <Check className="h-4 w-4" /> : num}
                </div>
                <span
                  className={`mt-1.5 hidden text-xs sm:block ${
                    current ? "font-medium text-charcoal" : "text-warmgrey"
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main Card */}
      <div className="mt-8 overflow-hidden rounded-lg border border-sand bg-white p-6 shadow-subtle sm:p-8">
        {loadingCatalog ? (
          <div className="flex items-center justify-center py-16 text-sm text-warmgrey">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose" />
            Loading salon services...
          </div>
        ) : catalogError ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {catalogError}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              {/* Step 1: Select Service */}
              {step === 1 && (
                <div>
                  <h2 className="font-serif text-2xl font-medium text-charcoal">
                    1. Select a Service
                  </h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    Only currently available treatments are shown below.
                  </p>

                  {services.length === 0 ? (
                    <p className="mt-6 text-sm text-warmgrey">
                      No active services are available for online booking right now.
                    </p>
                  ) : (
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      {services.map((svc) => {
                        const selected = svc.id === selectedServiceId;
                        return (
                          <button
                            key={svc.id}
                            type="button"
                            onClick={() => setSelectedServiceId(svc.id)}
                            aria-pressed={selected}
                            className={`flex flex-col rounded-lg border p-5 text-left transition-all ${
                              selected
                                ? "border-rose bg-rose-light/50 ring-1 ring-rose"
                                : "border-sand bg-ivory/40 hover:bg-beige/40"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium uppercase tracking-wider text-sage">
                                {svc.categoryName}
                              </span>
                              <span className="text-xs text-warmgrey">
                                {svc.durationMinutes} min
                              </span>
                            </div>
                            <span className="mt-1.5 font-serif text-lg font-medium text-charcoal">
                              {svc.name}
                            </span>
                            <span className="mt-1 line-clamp-2 text-xs text-warmgrey">
                              {svc.description}
                            </span>
                            <span className="mt-4 font-serif text-base font-semibold text-charcoal">
                              {formatCurrency(svc.price)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-8 flex justify-end">
                    <button
                      type="button"
                      disabled={!selectedServiceId}
                      onClick={() => setStep(2)}
                      className="rounded-md bg-rose px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-rose-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Continue to Date &amp; Specialist
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Select Specialist & Date */}
              {step === 2 && (
                <div>
                  <h2 className="font-serif text-2xl font-medium text-charcoal">
                    2. Select Specialist &amp; Date
                  </h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    Selected treatment:{" "}
                    <strong className="font-medium text-charcoal">
                      {selectedService?.name}
                    </strong>{" "}
                    ({selectedService?.durationMinutes} min ·{" "}
                    {selectedService ? formatCurrency(selectedService.price) : ""})
                  </p>

                  {staff.length > 0 && (
                    <div className="mt-6">
                      <span className="block text-sm font-medium text-charcoal">
                        Preferred Specialist
                      </span>
                      <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setSelectedStaffId(null)}
                          aria-pressed={selectedStaffId === null}
                          className={`flex items-center gap-3 rounded-lg border p-3.5 text-left transition-colors ${
                            selectedStaffId === null
                              ? "border-rose bg-rose-light/50 ring-1 ring-rose"
                              : "border-sand bg-ivory/40 hover:bg-beige/40"
                          }`}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-beige text-rose">
                            <Sparkles className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-charcoal">Any Available Specialist</p>
                            <p className="text-xs text-warmgrey">Fastest availability</p>
                          </div>
                        </button>

                        {staff.map((member) => {
                          const active = selectedStaffId === member.id;
                          return (
                            <button
                              key={member.id}
                              type="button"
                              onClick={() => setSelectedStaffId(member.id)}
                              aria-pressed={active}
                              className={`flex items-center gap-3 rounded-lg border p-3.5 text-left transition-colors ${
                                active
                                  ? "border-rose bg-rose-light/50 ring-1 ring-rose"
                                  : "border-sand bg-ivory/40 hover:bg-beige/40"
                              }`}
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-light text-sm font-semibold text-rose">
                                {member.fullName.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-charcoal">
                                  {member.fullName}
                                </p>
                                <p className="truncate text-xs text-warmgrey">{member.specialty}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="mt-6 max-w-xs">
                    <label
                      htmlFor="booking-date"
                      className="block text-sm font-medium text-charcoal"
                    >
                      Appointment Date
                    </label>
                    <div className="relative mt-2">
                      <Calendar
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-warmgrey"
                        aria-hidden="true"
                      />
                      <input
                        id="booking-date"
                        type="date"
                        min={todayIso()}
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full rounded-md border border-sand bg-white py-2.5 pl-10 pr-3 text-sm text-charcoal"
                      />
                    </div>
                    {holidayNote && (
                      <p className="mt-2 text-xs text-amber-700">{holidayNote}</p>
                    )}
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="rounded-md border border-sand bg-white px-5 py-2.5 text-sm font-medium text-charcoal hover:bg-beige"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={!selectedDate}
                      onClick={() => setStep(3)}
                      className="rounded-md bg-rose px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-rose-hover disabled:opacity-50"
                    >
                      View Available Times
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Select Time */}
              {step === 3 && (
                <div>
                  <h2 className="font-serif text-2xl font-medium text-charcoal">
                    3. Select a Time Slot
                  </h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    Availability for{" "}
                    <strong className="font-medium text-charcoal">{selectedDate}</strong>{" "}
                    with{" "}
                    <strong className="font-medium text-charcoal">
                      {selectedStaff ? selectedStaff.fullName : "Any Available Specialist"}
                    </strong>
                  </p>

                  <div className="mt-6">
                    {loadingSlots ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                          <div key={i} className="h-11 animate-pulse rounded-md bg-beige/60" />
                        ))}
                      </div>
                    ) : slotsError ? (
                      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                        {slotsError}
                      </div>
                    ) : availability?.closed ? (
                      <div className="rounded-md border border-sand bg-beige/50 p-5 text-sm text-charcoal">
                        <p className="font-medium">No appointments available on this date.</p>
                        <p className="mt-1 text-warmgrey">
                          {availability.closedReason || "Please choose another date."}
                        </p>
                      </div>
                    ) : !availability || availability.availableSlots.length === 0 ? (
                      <div className="rounded-md border border-sand bg-beige/50 p-5 text-sm text-charcoal">
                        All slots for this date are currently booked. Please select another date or specialist.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                        {availability.availableSlots.map((slot) => {
                          const active = selectedTime === slot.startTime;
                          return (
                            <button
                              key={slot.startTime}
                              type="button"
                              onClick={() => setSelectedTime(slot.startTime)}
                              aria-pressed={active}
                              className={`flex items-center justify-center gap-1.5 rounded-md border px-3 py-3 text-sm font-medium transition-all active:scale-[0.98] ${
                                active
                                  ? "border-rose bg-rose text-white shadow-subtle"
                                  : "border-sand bg-white text-charcoal hover:border-rose/50 hover:bg-beige/50"
                              }`}
                            >
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{slot.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="rounded-md border border-sand bg-white px-5 py-2.5 text-sm font-medium text-charcoal hover:bg-beige"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={!selectedTime}
                      onClick={() => setStep(4)}
                      className="rounded-md bg-rose px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-rose-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Continue to Details
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Customer Information */}
              {step === 4 && (
                <div>
                  <h2 className="font-serif text-2xl font-medium text-charcoal">
                    4. Your Contact Details
                  </h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    We will use these details to confirm your appointment request.
                  </p>

                  <div className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="full-name" className="block text-sm font-medium text-charcoal">
                        Full Name <span className="text-rose">*</span>
                      </label>
                      <input
                        id="full-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Sophia Laurent"
                        className="mt-1.5 w-full rounded-md border border-sand bg-white px-3.5 py-2.5 text-sm text-charcoal"
                      />
                      {fieldErrors.fullName && (
                        <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="email" className="block text-sm font-medium text-charcoal">
                          Email Address <span className="text-rose">*</span>
                        </label>
                        <input
                          id="email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="mt-1.5 w-full rounded-md border border-sand bg-white px-3.5 py-2.5 text-sm text-charcoal"
                        />
                        {fieldErrors.email && (
                          <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-charcoal">
                          Phone Number <span className="text-rose">*</span>
                        </label>
                        <input
                          id="phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+1 (555) 234-5678"
                          className="mt-1.5 w-full rounded-md border border-sand bg-white px-3.5 py-2.5 text-sm text-charcoal"
                        />
                        {fieldErrors.phone && (
                          <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="notes" className="block text-sm font-medium text-charcoal">
                        Notes or Preferences (Optional)
                      </label>
                      <textarea
                        id="notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Allergies, styling preferences, or anything we should prepare..."
                        className="mt-1.5 w-full rounded-md border border-sand bg-white px-3.5 py-2.5 text-sm text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="rounded-md border border-sand bg-white px-5 py-2.5 text-sm font-medium text-charcoal hover:bg-beige"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (validateCustomerStep()) setStep(5);
                      }}
                      className="rounded-md bg-rose px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-rose-hover"
                    >
                      Review Request
                    </button>
                  </div>
                </div>
              )}

              {/* Step 5: Review & Submit */}
              {step === 5 && selectedService && (
                <div>
                  <h2 className="font-serif text-2xl font-medium text-charcoal">
                    5. Review &amp; Submit
                  </h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    Please review your appointment details before submitting your request.
                  </p>

                  <dl className="mt-6 divide-y divide-sand rounded-lg border border-sand bg-ivory/60 px-5">
                    <div className="flex justify-between py-3.5 text-sm">
                      <dt className="text-warmgrey">Service</dt>
                      <dd className="font-medium text-charcoal">{selectedService.name}</dd>
                    </div>
                    <div className="flex justify-between py-3.5 text-sm">
                      <dt className="text-warmgrey">Specialist</dt>
                      <dd className="font-medium text-charcoal">
                        {selectedStaff ? selectedStaff.fullName : "Any Available Specialist"}
                      </dd>
                    </div>
                    <div className="flex justify-between py-3.5 text-sm">
                      <dt className="text-warmgrey">Date</dt>
                      <dd className="font-medium text-charcoal">{selectedDate}</dd>
                    </div>
                    <div className="flex justify-between py-3.5 text-sm">
                      <dt className="text-warmgrey">Time</dt>
                      <dd className="font-medium text-charcoal">
                        {formatTime12h(selectedTime)} ({selectedService.durationMinutes} min)
                      </dd>
                    </div>
                    <div className="flex justify-between py-3.5 text-sm">
                      <dt className="text-warmgrey">Starting Price</dt>
                      <dd className="font-serif text-base font-semibold text-charcoal">
                        {formatCurrency(selectedService.price)}
                      </dd>
                    </div>
                    <div className="flex justify-between py-3.5 text-sm">
                      <dt className="text-warmgrey">Guest</dt>
                      <dd className="text-right font-medium text-charcoal">
                        {fullName}
                        <span className="block text-xs font-normal text-warmgrey">
                          {email} · {phone}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-4 text-xs text-warmgrey">
                    Your request will be marked as <strong>Pending</strong> until a salon coordinator confirms it.
                  </p>

                  {submitError && (
                    <div
                      role="alert"
                      className="mt-4 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setStep(4)}
                      className="rounded-md border border-sand bg-white px-5 py-2.5 text-sm font-medium text-charcoal hover:bg-beige disabled:opacity-50"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmit}
                      className="inline-flex items-center gap-2 rounded-md bg-rose px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-rose-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      {submitting ? "Submitting Request..." : "Submit Appointment Request"}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

export default function BookPage() {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="py-20 text-center text-sm text-warmgrey">
            Loading booking experience...
          </div>
        }
      >
        <BookingFlowContent />
      </Suspense>
    </PublicShell>
  );
}
