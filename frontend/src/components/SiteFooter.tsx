import Link from "next/link";
import type { SalonSettings } from "@/lib/types";

const FALLBACK_SETTINGS: SalonSettings = {
  salonName: "SalonFlow",
  tagline: "Your Beauty, Your Moment.",
  description:
    "Discover professional salon experiences designed around you. Relax, refresh and feel your best.",
  phone: "+1 (555) 234-8910",
  email: "concierge@salonflow.example.com",
  address: "420 Mercer Street, Suite 2B, New York, NY 10013",
  instagramUrl: "https://instagram.com",
  facebookUrl: "https://facebook.com",
  slotIntervalMinutes: 30,
  currencyCode: "USD",
  openingHours: {
    MONDAY: { open: "09:00", close: "19:00", closed: false },
    TUESDAY: { open: "09:00", close: "19:00", closed: false },
    WEDNESDAY: { open: "09:00", close: "19:00", closed: false },
    THURSDAY: { open: "09:00", close: "20:00", closed: false },
    FRIDAY: { open: "09:00", close: "20:00", closed: false },
    SATURDAY: { open: "10:00", close: "18:00", closed: false },
    SUNDAY: { open: "10:00", close: "16:00", closed: true },
  },
  holidays: [],
};

const DAYS_ORDER = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

export function SiteFooter({ settings }: { settings?: SalonSettings | null }) {
  const s = settings ?? FALLBACK_SETTINGS;

  return (
    <footer className="border-t border-sand bg-beige/60 text-charcoal">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="font-serif text-2xl font-semibold">
              {s.salonName}
            </Link>
            <p className="text-sm leading-relaxed text-warmgrey">{s.description}</p>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-warmgrey">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-rose">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-rose">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/book" className="hover:text-rose">
                  Book Appointment
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-rose">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-rose">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-warmgrey">
              Contact
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-warmgrey">
              <li>{s.address}</li>
              <li>
                <a href={`tel:${s.phone}`} className="hover:text-charcoal">
                  {s.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${s.email}`} className="hover:text-charcoal">
                  {s.email}
                </a>
              </li>
            </ul>
            <div className="mt-4 flex gap-4 text-sm font-medium">
              {s.instagramUrl && (
                <a
                  href={s.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-charcoal underline decoration-sand underline-offset-4 hover:text-rose"
                >
                  Instagram
                </a>
              )}
              {s.facebookUrl && (
                <a
                  href={s.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-charcoal underline decoration-sand underline-offset-4 hover:text-rose"
                >
                  Facebook
                </a>
              )}
            </div>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-warmgrey">
              Hours
            </h3>
            <ul className="mt-4 space-y-1.5 text-xs text-warmgrey">
              {DAYS_ORDER.map((day) => {
                const h = s.openingHours?.[day];
                const label = day.charAt(0) + day.slice(1, 3).toLowerCase();
                return (
                  <li key={day} className="flex justify-between gap-4">
                    <span className="font-medium text-charcoal">{label}</span>
                    <span>{!h || h.closed ? "Closed" : `${h.open} – ${h.close}`}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-sand pt-6 text-xs text-warmgrey sm:flex-row">
          <p>
            © {new Date().getFullYear()} {s.salonName}. All rights reserved.
          </p>
          <Link href="/admin/login" className="hover:text-charcoal">
            Admin Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}
