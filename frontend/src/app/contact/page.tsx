"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Mail, MapPin, Phone } from "lucide-react";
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi
      .getSettings()
      .then(setSettings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicShell initialSettings={settings}>
      <section className="border-b border-sand bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <span className="editorial-label">Concierge</span>
          <h1 className="display-section mt-3 font-serif text-espresso">
            Visit &amp; Contact Us
          </h1>
          <p className="mt-4 max-w-2xl text-base text-warmgrey">
            Have a question about a treatment or need assistance with an existing reservation? Reach out to our concierge team directly.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-10 lg:py-24">
        <div className="space-y-8 border border-sand bg-surface p-8 sm:p-10">
          <div>
            <span className="editorial-label text-gold">Atelier Details</span>
            <h2 className="mt-2 font-serif text-3xl text-espresso">
              {settings?.salonName || "SalonFlow"}
            </h2>
          </div>

          {loading ? (
            <div className="space-y-4">
              <div className="h-6 w-3/4 animate-pulse bg-beige" />
              <div className="h-6 w-1/2 animate-pulse bg-beige" />
              <div className="h-6 w-2/3 animate-pulse bg-beige" />
            </div>
          ) : settings ? (
            <div className="space-y-5 text-sm">
              <div className="flex items-start gap-3.5">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-burgundy" aria-hidden="true" />
                <div>
                  <p className="font-medium text-espresso">Address</p>
                  <p className="mt-0.5 text-warmgrey">{settings.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-burgundy" aria-hidden="true" />
                <div>
                  <p className="font-medium text-espresso">Phone</p>
                  <a href={`tel:${settings.phone}`} className="mt-0.5 block text-warmgrey hover:text-espresso">
                    {settings.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-burgundy" aria-hidden="true" />
                <div>
                  <p className="font-medium text-espresso">Email</p>
                  <a href={`mailto:${settings.email}`} className="mt-0.5 block text-warmgrey hover:text-espresso">
                    {settings.email}
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-warmgrey">Unable to load salon contact information.</p>
          )}

          <div className="pt-2">
            <Link
              href="/book"
              className="inline-flex items-center gap-2 bg-burgundy px-6 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-surface transition-colors hover:bg-burgundy-hover"
            >
              <span>Book Online</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="border border-sand bg-surface p-8 sm:p-10">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-burgundy" aria-hidden="true" />
            <h2 className="font-serif text-3xl text-espresso">Opening Hours</h2>
          </div>

          {settings?.openingHours ? (
            <ul className="mt-6 divide-y divide-sand text-sm">
              {DAYS_ORDER.map((day) => {
                const h = settings.openingHours[day];
                const label = day.charAt(0) + day.slice(1).toLowerCase();
                return (
                  <li key={day} className="flex justify-between py-3.5">
                    <span className="font-medium text-espresso">{label}</span>
                    <span className="text-warmgrey">
                      {!h || h.closed ? "Closed" : `${h.open} – ${h.close}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-warmgrey">Loading salon hours...</p>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
