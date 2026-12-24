"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/about", label: "The Experience" },
  { href: "/services", label: "Services" },
  { href: "/#artists", label: "Our Artists" },
  { href: "/journal", label: "Journal" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({
  salonName = "SALONFLOW",
  transparentHero = false,
}: {
  salonName?: string;
  transparentHero?: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isOverlay = transparentHero && !scrolled && !mobileOpen;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        isOverlay
          ? "border-b border-white/15 bg-transparent text-surface"
          : "border-b border-sand bg-surface/95 text-espresso shadow-subtle backdrop-blur-md"
      }`}
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between px-4 transition-[height] duration-300 sm:px-6 lg:px-10 ${
          scrolled ? "h-16" : "h-20"
        }`}
      >
        <Link
          href="/"
          className="font-serif text-xl font-medium tracking-[0.14em] uppercase sm:text-2xl"
        >
          {salonName}
          <span className="text-gold">.</span>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`editorial-underline relative py-1 text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                  isOverlay
                    ? active
                      ? "text-surface"
                      : "text-surface/80 hover:text-surface"
                    : active
                      ? "text-burgundy"
                      : "text-warmgrey hover:text-espresso"
                }`}
              >
                {link.label}
                {active && (
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-px ${
                      isOverlay ? "bg-gold" : "bg-burgundy"
                    }`}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block">
          <Link
            href="/book"
            className={`inline-flex items-center justify-center border px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors ${
              isOverlay
                ? "border-surface/70 bg-surface/10 text-surface backdrop-blur-sm hover:bg-surface hover:text-espresso"
                : "border-burgundy bg-burgundy text-surface hover:bg-burgundy-hover"
            }`}
          >
            Book an Appointment
          </Link>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-3 lg:hidden">
          <Link
            href="/book"
            className={`border px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
              isOverlay
                ? "border-surface/70 text-surface hover:bg-surface hover:text-espresso"
                : "border-burgundy bg-burgundy text-surface"
            }`}
          >
            Book
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className={`inline-flex h-10 w-10 items-center justify-center border transition-colors ${
              isOverlay
                ? "border-surface/40 text-surface"
                : "border-sand bg-surface text-espresso"
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            aria-label="Mobile navigation"
            className="overflow-hidden border-t border-sand bg-surface px-4 py-6 text-espresso lg:hidden"
          >
            <div className="flex flex-col space-y-1">
              {NAV_LINKS.map((link, idx) => {
                const active = pathname === link.href;
                return (
                  <motion.div
                    key={link.href}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.04, duration: 0.25 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`block border-b border-sand/60 px-2 py-3.5 font-serif text-2xl transition-colors ${
                        active ? "text-burgundy" : "text-espresso hover:text-burgundy"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                );
              })}
              <div className="mt-5 grid grid-cols-2 gap-3 pt-2">
                <Link
                  href="/services"
                  onClick={() => setMobileOpen(false)}
                  className="border border-sand px-4 py-3.5 text-center text-xs font-medium uppercase tracking-[0.18em] text-espresso hover:border-espresso"
                >
                  Services
                </Link>
                <Link
                  href="/book"
                  onClick={() => setMobileOpen(false)}
                  className="bg-burgundy px-4 py-3.5 text-center text-xs font-medium uppercase tracking-[0.18em] text-surface hover:bg-burgundy-hover"
                >
                  Book Now
                </Link>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
