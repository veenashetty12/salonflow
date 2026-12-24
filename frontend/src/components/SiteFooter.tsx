import Link from "next/link";
import type { SalonSettings } from "@/lib/types";

const DAYS_ORDER = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

const TODAY_NAME = new Date()
  .toLocaleDateString("en-US", { weekday: "long" })
  .toUpperCase();

export function SiteFooter({ settings }: { settings?: SalonSettings | null }) {
  const salonName = settings?.salonName || "SalonFlow";

  return (
    <footer className="border-t border-sand bg-surface text-espresso">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <Link
              href="/"
              className="font-serif text-2xl font-medium tracking-[0.14em] uppercase"
            >
              {salonName}
              <span className="text-gold">.</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-warmgrey">
              {settings?.description ||
                "The art of feeling beautiful. Discover a more personal approach to beauty, artistry, and self-care."}
            </p>
            <div className="pt-2">
              <Link
                href="/book"
                className="inline-block border border-burgundy px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-burgundy transition-colors hover:bg-burgundy hover:text-surface"
              >
                Book an Appointment
              </Link>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="editorial-label">Navigation</h3>
            <ul className="mt-5 space-y-2.5 text-sm text-warmgrey">
              <li>
                <Link href="/about" className="hover:text-espresso">
                  The Experience
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-espresso">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/#artists" className="hover:text-espresso">
                  Our Artists
                </Link>
              </li>
              <li>
                <Link href="/journal" className="hover:text-espresso">
                  Journal
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-espresso">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="editorial-label">Visit &amp; Contact</h3>
            {settings ? (
              <ul className="mt-5 space-y-2.5 text-sm text-warmgrey">
                <li>{settings.address}</li>
                <li>
                  <a href={`tel:${settings.phone}`} className="hover:text-espresso">
                    {settings.phone}
                  </a>
                </li>
                <li>
                  <a href={`mailto:${settings.email}`} className="hover:text-espresso">
                    {settings.email}
                  </a>
                </li>
              </ul>
            ) : (
              <p className="mt-5 text-sm text-warmgrey">Loading salon contact details...</p>
            )}

            {(settings?.instagramUrl || settings?.facebookUrl) && (
              <div className="mt-5 flex gap-5 text-xs font-medium uppercase tracking-[0.14em]">
                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="border-b border-sand pb-0.5 text-espresso hover:border-burgundy hover:text-burgundy"
                  >
                    Instagram
                  </a>
                )}
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="border-b border-sand pb-0.5 text-espresso hover:border-burgundy hover:text-burgundy"
                  >
                    Facebook
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-3">
            <h3 className="editorial-label">Opening Hours</h3>
            {settings?.openingHours ? (
              <ul className="mt-5 space-y-1.5 text-xs text-warmgrey">
                {DAYS_ORDER.map((day) => {
                  const h = settings.openingHours[day];
                  const label = day.charAt(0) + day.slice(1, 3).toLowerCase();
                  const isToday = day === TODAY_NAME;
                  return (
                    <li
                      key={day}
                      className={`flex justify-between gap-4 border-b border-sand/50 py-1 ${
                        isToday ? "font-medium text-burgundy" : ""
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-medium text-espresso">
                        {isToday && <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />}
                        {label}
                      </span>
                      <span>{!h || h.closed ? "Closed" : `${h.open} – ${h.close}`}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-5 text-xs text-warmgrey">Loading hours...</p>
            )}
          </div>
        </div>

        <div className="mt-14 border-t border-sand pt-8">
          <p
            aria-hidden="true"
            className="select-none text-center font-serif text-[13vw] font-light uppercase leading-[0.88] tracking-[0.08em] text-sand/70 sm:text-[10vw]"
          >
            {salonName}
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-sand/70 pt-6 text-xs text-warmgrey sm:flex-row">
          <p>
            © {new Date().getFullYear()} {salonName}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/book" className="hover:text-espresso">
              Reservations
            </Link>
            <Link href="/admin/login" className="hover:text-espresso">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
