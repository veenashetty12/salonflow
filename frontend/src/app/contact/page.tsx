"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { publicApi } from "@/lib/api";
import type { SalonSettings } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";

const DAYS_ORDER = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

export default function ContactPage() {
  const [settings, setSettings] = useState<SalonSettings | null>(null);

  useEffect(() => {
    publicApi.getSettings().then(setSettings).catch(() => {});
  }, []);

  return (
    <PublicShell>
      <section className="border-b border-sand bg-beige/40">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
            Get in Touch
          </span>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-5xl">
            Visit &amp; Contact Us
          </h1>
          <p className="mt-3 max-w-2xl text-base text-warmgrey">
            Have a question about a treatment or need help with an existing reservation? Reach out to our concierge team.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="space-y-6 rounded-lg border border-sand bg-white p-8 shadow-subtle">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">
            Salon Details
          </h2>

          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-rose" aria-hidden="true" />
              <div>
                <p className="font-medium text-charcoal">Address</p>
                <p className="text-warmgrey">
                  {settings?.address || "420 Mercer Street, Suite 2B, New York, NY 10013"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-rose" aria-hidden="true" />
              <div>
                <p className="font-medium text-charcoal">Phone</p>
                <p className="text-warmgrey">
                  {settings?.phone || "+1 (555) 234-8910"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-rose" aria-hidden="true" />
              <div>
                <p className="font-medium text-charcoal">Email</p>
                <p className="text-warmgrey">
                  {settings?.email || "concierge@salonflow.example.com"}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <Link
              href="/book"
              className="inline-block rounded-md bg-rose px-6 py-3 text-sm font-medium text-white hover:bg-rose-hover"
            >
              Book an Appointment Online
            </Link>
          </div>
        </div>

        <div className="rounded-lg border border-sand bg-white p-8 shadow-subtle">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-rose" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-semibold text-charcoal">
              Opening Hours
            </h2>
          </div>

          <ul className="mt-6 divide-y divide-sand text-sm">
            {DAYS_ORDER.map((day) => {
              const h = settings?.openingHours?.[day];
              const label = day.charAt(0) + day.slice(1).toLowerCase();
              return (
                <li key={day} className="flex justify-between py-3">
                  <span className="font-medium text-charcoal">{label}</span>
                  <span className="text-warmgrey">
                    {!h ? "09:00 – 19:00" : h.closed ? "Closed" : `${h.open} – ${h.close}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </PublicShell>
  );
}
