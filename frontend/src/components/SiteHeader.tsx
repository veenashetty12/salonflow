"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ salonName = "SalonFlow" }: { salonName?: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-ivory/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="font-serif text-xl font-semibold tracking-tight text-charcoal sm:text-2xl"
        >
          {salonName}
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`text-sm font-medium transition-colors ${
                  active
                    ? "text-rose underline decoration-rose/60 underline-offset-8"
                    : "text-warmgrey hover:text-charcoal"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/book"
            className="rounded-md bg-rose px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-rose-hover"
          >
            Book Appointment
          </Link>
        </nav>

        {/* Mobile actions */}
        <div className="flex items-center gap-3 md:hidden">
          <Link
            href="/book"
            className="rounded-md bg-rose px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-hover"
          >
            Book Now
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-sand bg-white text-charcoal"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-sand bg-ivory px-4 py-4 md:hidden"
        >
          <div className="flex flex-col space-y-2">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-md px-3 py-3 text-base font-medium ${
                    active ? "bg-beige text-charcoal" : "text-warmgrey hover:bg-beige/60 hover:text-charcoal"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/book"
              onClick={() => setMobileOpen(false)}
              className="mt-2 rounded-md bg-rose px-4 py-3 text-center text-base font-medium text-white hover:bg-rose-hover"
            >
              Book Appointment
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
