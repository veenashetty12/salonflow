"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Clock, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { ApiError, formatCurrency, formatTime12h, publicApi } from "@/lib/api";
import type { AvailabilityResponse, SalonService, SalonSettings, StaffMember } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { BookingCalendar } from "@/components/BookingCalendar";

const STEPS = [
  "Select Service",
  "Select Specialist",
  "Select Date",
  "Select Time",
  "Details & Review",
];

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80";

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
    Promise.all([publicApi.getServices(), publicApi.getSettings().catch(() => null)])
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

  const currencyCode = settings?.currencyCode || "USD";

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !selectedDate || !selectedTime || submitting) return;
    if (!validateCustomerStep()) return;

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
      toast.success("Appointment request submitted.");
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <div className="border-b border-sand pb-8">
        <span className="editorial-label">Reservations</span>
        <h1 className="display-section mt-2 font-serif text-espresso">
          Reserve Your Moment
        </h1>
        <p className="mt-2 max-w-xl text-sm text-warmgrey sm:text-base">
          Select your ritual, preferred artist, and real-time available time slot.
        </p>

        {/* Progress Bar & Stepper */}
        <nav aria-label="Booking progress" className="mt-8">
          <div className="mb-4 h-0.5 w-full bg-sand">
            <motion.div
              className="h-full bg-burgundy"
              initial={false}
              animate={{ width: `${(step / STEPS.length) * 100}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>
          <ol className="grid grid-cols-5 gap-2">
            {STEPS.map((label, idx) => {
              const num = idx + 1;
              const current = step === num;
              const completed = step > num;
              return (
                <li key={label} className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center border text-xs transition-colors ${
                      completed
                        ? "border-burgundy bg-burgundy text-surface"
                        : current
                          ? "border-espresso bg-espresso text-surface"
                          : "border-sand bg-surface text-warmgrey"
                    }`}
                  >
                    {completed ? <Check className="h-3.5 w-3.5" /> : num}
                  </span>
                  <span
                    className={`hidden text-[11px] uppercase tracking-[0.12em] sm:block ${
                      current ? "font-medium text-espresso" : "text-warmgrey"
                    }`}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Main Split Container: Interactive Flow + Sticky Reservation Dossier */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="border border-sand bg-surface p-6 sm:p-10 lg:col-span-8">
        {loadingCatalog ? (
          <div className="flex items-center justify-center py-20 text-sm text-warmgrey">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-burgundy" />
            Loading salon treatments...
          </div>
        ) : catalogError ? (
          <div className="border border-red-200 bg-red-50 p-5 text-sm text-red-800">
            {catalogError}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {/* STEP 1 — SELECT SERVICE */}
              {step === 1 && (
                <div>
                  <h2 className="font-serif text-3xl text-espresso">1. Select a Service</h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    Only active treatments are available for online booking.
                  </p>

                  {services.length === 0 ? (
                    <p className="mt-8 text-sm text-warmgrey">
                      No active services are available right now.
                    </p>
                  ) : (
                    <div className="mt-6 grid gap-5 sm:grid-cols-2">
                      {services.map((svc) => {
                        const selected = svc.id === selectedServiceId;
                        return (
                          <button
                            key={svc.id}
                            type="button"
                            onClick={() => setSelectedServiceId(svc.id)}
                            aria-pressed={selected}
                            className={`group flex flex-col overflow-hidden border text-left transition-all ${
                              selected
                                ? "border-burgundy bg-rose-light/30 ring-1 ring-burgundy"
                                : "border-sand bg-ivory/40 hover:border-espresso"
                            }`}
                          >
                            <div className="relative aspect-[16/9] w-full overflow-hidden bg-beige">
                              <Image
                                src={svc.imageUrl || FALLBACK_IMAGE}
                                alt={svc.name}
                                fill
                                sizes="(max-width: 640px) 100vw, 50vw"
                                className="object-cover"
                              />
                            </div>
                            <div className="flex flex-1 flex-col p-5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="editorial-label text-[10px] text-gold">
                                  {svc.categoryName}
                                </span>
                                <span className="text-xs text-warmgrey">
                                  {svc.durationMinutes} min
                                </span>
                              </div>
                              <span className="mt-1.5 font-serif text-xl text-espresso">
                                {svc.name}
                              </span>
                              <span className="mt-1 line-clamp-2 text-xs text-warmgrey">
                                {svc.description}
                              </span>
                              <span className="mt-4 font-serif text-lg text-espresso">
                                {formatCurrency(svc.price, currencyCode)}
                              </span>
                            </div>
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
                      className="inline-flex items-center gap-2 bg-burgundy px-7 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-surface transition-colors hover:bg-burgundy-hover disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span>Select Specialist</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2 — SELECT SPECIALIST */}
              {step === 2 && (
                <div>
                  <h2 className="font-serif text-3xl text-espresso">2. Select Your Artist</h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    Treatment: <strong className="font-medium text-espresso">{selectedService?.name}</strong>{" "}
                    ({selectedService?.durationMinutes} min ·{" "}
                    {selectedService ? formatCurrency(selectedService.price, currencyCode) : ""})
                  </p>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSelectedStaffId(null)}
                      aria-pressed={selectedStaffId === null}
                      className={`flex items-center gap-4 border p-5 text-left transition-colors ${
                        selectedStaffId === null
                          ? "border-burgundy bg-rose-light/30 ring-1 ring-burgundy"
                          : "border-sand bg-ivory/40 hover:border-espresso"
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-sand bg-surface text-burgundy">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-serif text-lg text-espresso">Any Available Specialist</p>
                        <p className="text-xs text-warmgrey">
                          Automatically pairs you with the first qualified artist available
                        </p>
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
                          className={`flex items-center gap-4 border p-5 text-left transition-colors ${
                            active
                              ? "border-burgundy bg-rose-light/30 ring-1 ring-burgundy"
                              : "border-sand bg-ivory/40 hover:border-espresso"
                          }`}
                        >
                          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border border-sand bg-beige font-serif text-lg text-espresso">
                            {member.avatarUrl ? (
                              <Image
                                src={member.avatarUrl}
                                alt={member.fullName}
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            ) : (
                              member.fullName.charAt(0)
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-serif text-lg text-espresso">
                              {member.fullName}
                            </p>
                            <p className="truncate text-xs text-warmgrey">{member.specialty}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-2 border border-sand px-5 py-3 text-xs font-medium uppercase tracking-[0.16em] text-espresso hover:border-espresso"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-2 bg-burgundy px-7 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-surface hover:bg-burgundy-hover"
                    >
                      <span>Select Date</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3 — SELECT DATE */}
              {step === 3 && (
                <div>
                  <h2 className="font-serif text-3xl text-espresso">3. Select a Date</h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    Artist:{" "}
                    <strong className="font-medium text-espresso">
                      {selectedStaff ? selectedStaff.fullName : "Any Available Specialist"}
                    </strong>
                  </p>

                  <div className="mt-6 max-w-md">
                    <BookingCalendar
                      value={selectedDate}
                      onChange={setSelectedDate}
                      settings={settings}
                    />
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-2 border border-sand px-5 py-3 text-xs font-medium uppercase tracking-[0.16em] text-espresso hover:border-espresso"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      disabled={!selectedDate}
                      onClick={() => setStep(4)}
                      className="inline-flex items-center gap-2 bg-burgundy px-7 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-surface hover:bg-burgundy-hover disabled:opacity-45"
                    >
                      <span>View Available Times</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4 — SELECT TIME */}
              {step === 4 && (
                <div>
                  <h2 className="font-serif text-3xl text-espresso">4. Select a Time Slot</h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    Live availability for{" "}
                    <strong className="font-medium text-espresso">{selectedDate}</strong>
                  </p>

                  <div className="mt-6">
                    {loadingSlots ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                          <div key={i} className="h-12 animate-pulse bg-beige" />
                        ))}
                      </div>
                    ) : slotsError ? (
                      <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                        {slotsError}
                      </div>
                    ) : availability?.closed ? (
                      <div className="border border-sand bg-ivory p-6 text-sm">
                        <p className="font-medium text-espresso">
                          No appointments available on this date.
                        </p>
                        <p className="mt-1 text-warmgrey">
                          {availability.closedReason || "Please choose another date."}
                        </p>
                      </div>
                    ) : !availability || availability.availableSlots.length === 0 ? (
                      <div className="border border-sand bg-ivory p-6 text-sm text-espresso">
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
                              className={`flex items-center justify-center gap-2 border px-3 py-3.5 text-sm font-medium transition-colors ${
                                active
                                  ? "border-burgundy bg-burgundy text-surface"
                                  : "border-sand bg-ivory/60 text-espresso hover:border-burgundy"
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
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-2 border border-sand px-5 py-3 text-xs font-medium uppercase tracking-[0.16em] text-espresso hover:border-espresso"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      disabled={!selectedTime}
                      onClick={() => setStep(5)}
                      className="inline-flex items-center gap-2 bg-burgundy px-7 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-surface hover:bg-burgundy-hover disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span>Details &amp; Review</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 5 — CUSTOMER DETAILS & REVIEW */}
              {step === 5 && selectedService && (
                <form onSubmit={handleSubmit}>
                  <h2 className="font-serif text-3xl text-espresso">
                    5. Guest Details &amp; Confirmation
                  </h2>
                  <p className="mt-1 text-sm text-warmgrey">
                    Enter your contact information and review your reservation summary.
                  </p>

                  <div className="mt-6 grid gap-8 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                      <div>
                        <label htmlFor="full-name" className="block text-xs font-medium uppercase tracking-wider text-espresso">
                          Full Name <span className="text-burgundy">*</span>
                        </label>
                        <input
                          id="full-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Sophia Laurent"
                          className="mt-1.5 w-full border border-sand bg-ivory/40 px-3.5 py-2.5 text-sm text-espresso"
                        />
                        {fieldErrors.fullName && (
                          <p className="mt-1 text-xs text-red-700">{fieldErrors.fullName}</p>
                        )}
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="email" className="block text-xs font-medium uppercase tracking-wider text-espresso">
                            Email Address <span className="text-burgundy">*</span>
                          </label>
                          <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="mt-1.5 w-full border border-sand bg-ivory/40 px-3.5 py-2.5 text-sm text-espresso"
                          />
                          {fieldErrors.email && (
                            <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
                          )}
                        </div>

                        <div>
                          <label htmlFor="phone" className="block text-xs font-medium uppercase tracking-wider text-espresso">
                            Phone Number <span className="text-burgundy">*</span>
                          </label>
                          <input
                            id="phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+1 (555) 234-5678"
                            className="mt-1.5 w-full border border-sand bg-ivory/40 px-3.5 py-2.5 text-sm text-espresso"
                          />
                          {fieldErrors.phone && (
                            <p className="mt-1 text-xs text-red-700">{fieldErrors.phone}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="notes" className="block text-xs font-medium uppercase tracking-wider text-espresso">
                          Notes or Preferences (Optional)
                        </label>
                        <textarea
                          id="notes"
                          rows={3}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Allergies, styling preferences, or notes for your artist..."
                          className="mt-1.5 w-full border border-sand bg-ivory/40 px-3.5 py-2.5 text-sm text-espresso"
                        />
                      </div>
                    </div>

                    <div className="border border-sand bg-ivory p-6 lg:col-span-5">
                      <span className="editorial-label text-gold">Reservation Summary</span>
                      <dl className="mt-4 divide-y divide-sand text-sm">
                        <div className="flex justify-between py-3">
                          <dt className="text-warmgrey">Service</dt>
                          <dd className="text-right font-medium text-espresso">{selectedService.name}</dd>
                        </div>
                        <div className="flex justify-between py-3">
                          <dt className="text-warmgrey">Specialist</dt>
                          <dd className="text-right font-medium text-espresso">
                            {selectedStaff ? selectedStaff.fullName : "Any Available"}
                          </dd>
                        </div>
                        <div className="flex justify-between py-3">
                          <dt className="text-warmgrey">Date</dt>
                          <dd className="font-medium text-espresso">{selectedDate}</dd>
                        </div>
                        <div className="flex justify-between py-3">
                          <dt className="text-warmgrey">Time</dt>
                          <dd className="font-medium text-espresso">
                            {formatTime12h(selectedTime)} ({selectedService.durationMinutes} min)
                          </dd>
                        </div>
                        <div className="flex justify-between py-3">
                          <dt className="text-warmgrey">Starting Price</dt>
                          <dd className="font-serif text-lg font-medium text-espresso">
                            {formatCurrency(selectedService.price, currencyCode)}
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-4 text-xs leading-relaxed text-warmgrey">
                        Your request will be marked as <strong>Pending</strong> until our salon coordinator confirms it.
                      </p>
                    </div>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="mt-6 flex items-start gap-2.5 border border-red-200 bg-red-50 p-4 text-sm text-red-800"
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
                      className="inline-flex items-center gap-2 border border-sand px-5 py-3 text-xs font-medium uppercase tracking-[0.16em] text-espresso hover:border-espresso disabled:opacity-50"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 bg-burgundy px-7 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-surface transition-colors hover:bg-burgundy-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{submitting ? "Submitting Request..." : "Confirm Appointment Request"}</span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </AnimatePresence>
        )}
        </div>

        {/* Sticky Reservation Dossier Sidebar */}
        <aside
          aria-label="Reservation Dossier"
          className="border border-sand bg-surface p-6 lg:sticky lg:top-28 lg:col-span-4"
        >
          <span className="editorial-label text-gold">Reservation Dossier</span>
          <h2 className="mt-1 font-serif text-2xl text-espresso">Your Selection</h2>

          <dl className="mt-5 divide-y divide-sand text-sm">
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="text-warmgrey">Treatment</dt>
              <dd className="text-right font-medium text-espresso">
                {selectedService ? selectedService.name : "Not selected"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="text-warmgrey">Specialist</dt>
              <dd className="text-right font-medium text-espresso">
                {selectedService
                  ? selectedStaff
                    ? selectedStaff.fullName
                    : "Any Available"
                  : "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="text-warmgrey">Date</dt>
              <dd className="text-right font-medium text-espresso">
                {step >= 3 ? selectedDate : "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="text-warmgrey">Time</dt>
              <dd className="text-right font-medium text-espresso">
                {selectedTime
                  ? `${formatTime12h(selectedTime)} (${selectedService?.durationMinutes ?? 0} min)`
                  : "—"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-warmgrey">Starting Price</dt>
              <dd className="font-serif text-xl text-espresso">
                {selectedService ? formatCurrency(selectedService.price, currencyCode) : "—"}
              </dd>
            </div>
          </dl>

          <p className="mt-4 border-t border-sand pt-4 text-xs leading-relaxed text-warmgrey">
            Availability is checked in real time. Once submitted, your request is held for studio confirmation.
          </p>
        </aside>
      </div>
    </div>
  );
}

export default function BookPage() {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="py-24 text-center text-sm text-warmgrey">
            Loading booking experience...
          </div>
        }
      >
        <BookingFlowContent />
      </Suspense>
    </PublicShell>
  );
}
