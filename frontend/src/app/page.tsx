"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, Clock } from "lucide-react";
import { formatCurrency, publicApi } from "@/lib/api";
import type { SalonService, SalonSettings, StaffMember } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { BeautyArchive, type ArchiveImage } from "@/components/BeautyArchive";
import {
  EASE_EDITORIAL,
  EditorialLineReveal,
  EditorialReveal,
  HairlineReveal,
  ImageMaskReveal,
  ParallaxFrame,
  ScrollScaleFrame,
  WordReveal,
} from "@/components/motion/EditorialMotion";

import { IntroCurtain, KineticType, LuxuryEmblem3D, RitualFinder, VisitJourney } from "@/components/motion/Luxe";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1600&q=85";
const PHILOSOPHY_IMAGE =
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1000&q=85";
const PHILOSOPHY_DETAIL_IMAGE =
  "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=85";
const SANCTUARY_IMAGE =
  "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1600&q=85";

const ARCHIVE_IMAGES: ArchiveImage[] = [
  {
    src: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=1000&q=80",
    alt: "Editorial blowout and hair movement in warm studio light",
    caption: "01 · Signature Blowout & Texture",
    aspectClass: "aspect-[4/5]",
  },
  {
    src: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=80",
    alt: "Restorative facial treatment suite in neutral tones",
    caption: "02 · Barrier Renewal Suite",
    aspectClass: "aspect-[3/4]",
  },
  {
    src: "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=1000&q=80",
    alt: "Botanical facial ritual and lymphatic sculpting",
    caption: "03 · Sculpting Facial Ritual",
    aspectClass: "aspect-[4/3]",
  },
  {
    src: "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?auto=format&fit=crop&w=1000&q=80",
    alt: "Quiet manicure and pedicure lounge",
    caption: "04 · Nail & Spa Lounge",
    aspectClass: "aspect-[16/10]",
  },
];

export default function HomePage() {
  const [allServices, setAllServices] = useState<SalonService[]>([]);
  const [featuredServices, setFeaturedServices] = useState<SalonService[]>([]);
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [settings, setSettings] = useState<SalonSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    Promise.all([
      publicApi.getServices().catch(() => []),
      publicApi.getStaff().catch(() => []),
      publicApi.getSettings().catch(() => null),
    ])
      .then(([svcs, staffList, s]) => {
        setAllServices(svcs);
        const featured = svcs.filter((item) => item.featured);
        setFeaturedServices((featured.length > 0 ? featured : svcs).slice(0, 5));
        setStaff(staffList);
        setSettings(s);
      })
      .finally(() => setLoading(false));
  }, []);

  const serviceNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of allServices) {
      map.set(s.id, s.name);
    }
    return map;
  }, [allServices]);

  const currencyCode = settings?.currencyCode || "USD";
  const activeService = featuredServices[activeServiceIdx] ?? featuredServices[0] ?? null;
  const salonName = settings?.salonName || "SalonFlow";

  return (
    <PublicShell transparentHero initialSettings={settings}>
      <IntroCurtain name={salonName} />
      {/* SECTION A — CINEMATIC EDITORIAL HERO */}
      <section className="relative flex min-h-[92vh] items-end overflow-hidden bg-espresso text-surface lg:min-h-screen">
        <ParallaxFrame offset={44} className="absolute inset-0">
          <Image
            src={HERO_IMAGE}
            alt="Luxury editorial salon sanctuary"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-75"
          />
        </ParallaxFrame>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso via-espresso/50 to-espresso/25" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-12 pt-32 sm:px-6 lg:px-10 lg:pb-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="space-y-6 lg:col-span-8">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-gold" aria-hidden="true" />
                <p className="editorial-label text-gold">
                  {salonName} · The Art of Feeling Beautiful
                </p>
              </div>
              <WordReveal
                text="Beauty is an art."
                className="display-hero font-serif font-light text-surface"
                delay={0.08}
              />
              <EditorialReveal delay={0.3}>
                <p className="max-w-lg text-base leading-relaxed text-surface/85 sm:text-lg">
                  Discover a more personal approach to beauty, artistry and self-care.
                </p>
              </EditorialReveal>
              <EditorialReveal delay={0.4}>
                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                  <Link
                    href="/book"
                    className="group inline-flex items-center justify-center gap-2.5 bg-burgundy px-7 py-4 text-xs font-medium uppercase tracking-[0.2em] text-surface transition-colors hover:bg-burgundy-hover"
                  >
                    <span>Book Your Experience</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex items-center justify-center border border-surface/50 px-7 py-4 text-xs font-medium uppercase tracking-[0.2em] text-surface transition-colors hover:bg-surface hover:text-espresso"
                  >
                    Explore the Salon
                  </Link>
                </div>
              </EditorialReveal>
            </div>

            <div className="hidden flex-col justify-between gap-6 border-l border-white/20 pl-6 text-xs text-surface/80 lg:col-span-4 lg:flex">
              <LuxuryEmblem3D label="Botanical Atelier" />
              <div>
                <p className="editorial-label text-gold">Atelier</p>
                <p className="mt-2 leading-relaxed">
                  {settings?.address || "By appointment"}
                </p>
                {settings?.phone && <p className="mt-1">{settings.phone}</p>}
                {settings?.email && <p className="mt-0.5 text-surface/65">{settings.email}</p>}
              </div>
              <a
                href="#philosophy"
                className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-surface/75 transition-colors hover:text-gold"
              >
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Scroll to explore</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ARCHITECTURAL EDITORIAL TICKER */}
      <div className="overflow-hidden border-b border-sand bg-surface py-3.5">
        <div
          className={
            prefersReduced
              ? "mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-6 px-4 text-[11px] uppercase tracking-[0.24em] text-warmgrey"
              : "animate-editorial-marquee items-center text-[11px] uppercase tracking-[0.24em] text-warmgrey"
          }
        >
          {(prefersReduced ? [0] : [0, 1]).map((dup) => (
            <div key={dup} className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={dup === 1}>
              <span>{salonName}</span>
              <span className="text-gold">·</span>
              <span>The Art of Feeling Beautiful</span>
              <span className="text-gold">·</span>
              <span>Hair, Skin &amp; Nail Rituals</span>
              <span className="text-gold">·</span>
              <span>Real-Time Studio Availability</span>
              <span className="text-gold">·</span>
              <span>Unhurried One-on-One Care</span>
              <span className="text-gold">·</span>
            </div>
          ))}
        </div>
      </div>

      <KineticType />

      {/* SECTION B — AESOP-INSPIRED STICKY SPLIT BRAND PHILOSOPHY */}
      <section id="philosophy" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10 lg:py-32">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start">
          <div className="space-y-7 lg:sticky lg:top-28 lg:col-span-5 lg:pr-6">
            <div>
              <EditorialReveal>
                <span className="editorial-label">01 · Brand Philosophy</span>
              </EditorialReveal>
              <EditorialLineReveal delay={0.08}>
                <h2 className="display-section mt-4 font-serif text-espresso">
                  Not just a service. A moment that belongs entirely to you.
                </h2>
              </EditorialLineReveal>
            </div>

            <EditorialReveal delay={0.14}>
              <p className="text-base leading-relaxed text-warmgrey">
                {settings?.description ||
                  "Every appointment is unhurried, deeply considered, and tailored around your hair texture, skin rhythm, and personal sense of ease."}
              </p>
            </EditorialReveal>

            <div className="space-y-4 pt-2">
              <HairlineReveal />
              <EditorialReveal delay={0.16} className="flex items-baseline justify-between gap-4 py-1">
                <span className="editorial-label text-[10px] text-gold">01</span>
                <span className="flex-1 text-sm text-espresso">
                  Thoughtful consultation before every treatment
                </span>
              </EditorialReveal>
              <HairlineReveal delay={0.06} />
              <EditorialReveal delay={0.2} className="flex items-baseline justify-between gap-4 py-1">
                <span className="editorial-label text-[10px] text-gold">02</span>
                <span className="flex-1 text-sm text-espresso">
                  Botanical-forward formulations &amp; barrier care
                </span>
              </EditorialReveal>
              <HairlineReveal delay={0.12} />
              <EditorialReveal delay={0.24} className="flex items-baseline justify-between gap-4 py-1">
                <span className="editorial-label text-[10px] text-gold">03</span>
                <span className="flex-1 text-sm text-espresso">
                  Unhurried pacing in calm, sunlit suites
                </span>
              </EditorialReveal>
              <HairlineReveal delay={0.18} />
            </div>

            <EditorialReveal delay={0.28}>
              <Link
                href="/about"
                className="editorial-underline inline-flex items-center gap-2 pb-1 text-xs font-medium uppercase tracking-[0.18em] text-espresso transition-colors hover:text-burgundy"
              >
                <span>Discover The Experience</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </EditorialReveal>
          </div>

          <div className="space-y-10 lg:col-span-7">
            <ImageMaskReveal>
              <ScrollScaleFrame className="border border-sand bg-beige">
                <div className="relative aspect-[4/5] w-full">
                  <Image
                    src={PHILOSOPHY_IMAGE}
                    alt="Editorial beauty preparation inside the salon"
                    fill
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    className="object-cover"
                  />
                </div>
              </ScrollScaleFrame>
            </ImageMaskReveal>

            <div className="grid gap-6 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-7 sm:col-start-6">
                <ImageMaskReveal delay={0.12}>
                  <ScrollScaleFrame className="border border-sand bg-beige">
                    <div className="relative aspect-[4/3] w-full">
                      <Image
                        src={PHILOSOPHY_DETAIL_IMAGE}
                        alt="Calm facial suite and restorative treatment setup"
                        fill
                        sizes="(max-width: 1024px) 100vw, 32vw"
                        className="object-cover"
                      />
                    </div>
                  </ScrollScaleFrame>
                </ImageMaskReveal>
                <p className="mt-3 text-xs text-warmgrey">
                  Private suites designed for quiet, restorative focus.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C — LOCOMOTIVE-INSPIRED INTERACTIVE SIGNATURE MENU */}
      <section className="border-y border-sand bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
          <div className="flex flex-col justify-between gap-6 border-b border-sand pb-8 sm:flex-row sm:items-end">
            <div>
              <span className="editorial-label">02 · Signature Menu</span>
              <EditorialLineReveal>
                <h2 className="display-section mt-3 font-serif text-espresso">
                  The art of transformation.
                </h2>
              </EditorialLineReveal>
            </div>
            <Link
              href="/services"
              className="editorial-underline inline-flex items-center gap-2 pb-0.5 text-xs font-medium uppercase tracking-[0.18em] text-burgundy hover:text-espresso"
            >
              <span>View Full Menu</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-12 grid gap-10 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 animate-pulse border border-sand bg-beige/60" />
                ))}
              </div>
              <div className="hidden aspect-[4/5] animate-pulse border border-sand bg-beige/60 lg:col-span-5 lg:block" />
            </div>
          ) : featuredServices.length === 0 ? (
            <p className="mt-12 text-sm text-warmgrey">
              Our service menu is currently being curated. Please check back shortly.
            </p>
          ) : (
            <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:items-start">
              {/* Interactive Editorial Index List */}
              <div className="divide-y divide-sand border-b border-sand lg:col-span-7">
                {featuredServices.map((service, idx) => {
                  const isActive = idx === activeServiceIdx;
                  const num = String(idx + 1).padStart(2, "0");
                  return (
                    <article
                      key={service.id}
                      onMouseEnter={() => setActiveServiceIdx(idx)}
                      onFocus={() => setActiveServiceIdx(idx)}
                      className={`group py-6 transition-colors duration-300 sm:py-8 ${
                        isActive ? "bg-ivory/50" : "hover:bg-ivory/30"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4 px-2 sm:px-4">
                        <div className="flex items-start gap-4 sm:gap-6">
                          <span
                            className={`pt-1 font-mono text-xs transition-colors ${
                              isActive ? "text-burgundy" : "text-warmgrey"
                            }`}
                          >
                            {num}
                          </span>
                          <div>
                            <span className="editorial-label text-[10px] text-gold">
                              {service.categoryName}
                            </span>
                            <h3 className="mt-1 font-serif text-2xl text-espresso transition-transform duration-300 group-hover:translate-x-1 sm:text-3xl">
                              <Link
                                href={`/book?serviceId=${service.id}`}
                                className="focus-visible:outline-none"
                              >
                                {service.name}
                              </Link>
                            </h3>
                            <p className="mt-2 max-w-md text-sm leading-relaxed text-warmgrey">
                              {service.description}
                            </p>
                            <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-warmgrey">
                              <span className="inline-flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                                {service.durationMinutes} min
                              </span>
                              <Link
                                href={`/book?serviceId=${service.id}`}
                                className="inline-flex items-center gap-1.5 font-medium uppercase tracking-[0.16em] text-burgundy hover:text-espresso"
                              >
                                <span>Book Ritual</span>
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            </div>
                          </div>
                        </div>

                        <span className="shrink-0 font-serif text-xl text-espresso sm:text-2xl">
                          {formatCurrency(service.price, currencyCode)}
                        </span>
                      </div>

                      {/* Mobile Inline Thumbnail */}
                      <div className="mt-5 px-2 lg:hidden">
                        <div className="relative aspect-[16/10] w-full overflow-hidden border border-sand bg-beige">
                          <Image
                            src={service.imageUrl || PHILOSOPHY_IMAGE}
                            alt={service.name}
                            fill
                            sizes="100vw"
                            className="object-cover"
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop Sticky Live Preview Frame */}
              {activeService && (
                <div className="hidden lg:sticky lg:top-28 lg:col-span-5 lg:block">
                  <div className="border border-sand bg-ivory p-4">
                    <div className="relative aspect-[4/5] w-full overflow-hidden border border-sand bg-beige">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={activeService.id}
                          initial={prefersReduced ? false : { opacity: 0, scale: 1.03 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={prefersReduced ? undefined : { opacity: 0 }}
                          transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                          className="absolute inset-0"
                        >
                          <Image
                            src={activeService.imageUrl || PHILOSOPHY_IMAGE}
                            alt={activeService.name}
                            fill
                            sizes="40vw"
                            className="object-cover"
                          />
                        </motion.div>
                      </AnimatePresence>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-4 border-t border-sand pt-4">
                      <div>
                        <p className="editorial-label text-[10px] text-gold">
                          {activeService.categoryName} · {activeService.durationMinutes} min
                        </p>
                        <p className="mt-1 font-serif text-2xl text-espresso">
                          {activeService.name}
                        </p>
                      </div>
                      <Link
                        href={`/book?serviceId=${activeService.id}`}
                        className="shrink-0 bg-burgundy px-5 py-3 text-[11px] font-medium uppercase tracking-[0.18em] text-surface transition-colors hover:bg-burgundy-hover"
                      >
                        Reserve
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <RitualFinder services={allServices} currency={currencyCode} />

      {/* SECTION D — TONI&GUY-INSPIRED EDITORIAL ARTIST DOSSIER */}
      <section id="artists" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <span className="editorial-label">03 · Our Artists</span>
            <EditorialLineReveal>
              <h2 className="display-section mt-3 font-serif text-espresso">
                Meet the hands behind the artistry.
              </h2>
            </EditorialLineReveal>
          </div>
          <p className="max-w-xs text-xs leading-relaxed text-warmgrey">
            Each specialist is matched to the exact treatments they practice for focused, unhurried mastery.
          </p>
        </div>

        {loading ? (
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 animate-pulse border border-sand bg-beige/60" />
            ))}
          </div>
        ) : staff.length === 0 ? (
          <p className="mt-10 text-sm text-warmgrey">
            Specialist profiles are currently being updated.
          </p>
        ) : (
          <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {staff.map((artist, idx) => {
              const artistServices = (artist.serviceIds || [])
                .map((id) => serviceNameMap.get(id))
                .filter((name): name is string => Boolean(name))
                .slice(0, 3);

              return (
                <EditorialReveal
                  key={artist.id}
                  delay={idx * 0.08}
                  className={idx % 3 === 1 ? "lg:mt-12" : ""}
                >
                  <article className="group border-b border-sand pb-7">
                    <ImageMaskReveal delay={idx * 0.06}>
                      <div className="relative aspect-[3/4] w-full overflow-hidden border border-sand bg-beige">
                        {artist.avatarUrl ? (
                          <Image
                            src={artist.avatarUrl}
                            alt={artist.fullName}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center font-serif text-5xl text-warmgrey">
                            {artist.fullName.charAt(0)}
                          </div>
                        )}
                        <span className="absolute left-3 top-3 border border-white/25 bg-espresso/75 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-surface backdrop-blur-sm">
                          ARTIST {String(idx + 1).padStart(2, "0")}
                        </span>
                      </div>
                    </ImageMaskReveal>

                    <p className="editorial-label mt-5 text-[10px] text-gold">
                      {artist.specialty}
                    </p>
                    <h3 className="mt-1 font-serif text-2xl text-espresso sm:text-3xl">
                      {artist.fullName}
                    </h3>
                    {artist.bio && (
                      <p className="mt-2 text-sm leading-relaxed text-warmgrey">
                        {artist.bio}
                      </p>
                    )}

                    {artistServices.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {artistServices.map((name) => (
                          <span
                            key={name}
                            className="border border-sand bg-surface px-2.5 py-1 text-[11px] text-warmgrey"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    )}

                    <Link
                      href="/book"
                      className="editorial-underline mt-5 inline-flex items-center gap-1.5 pb-0.5 text-xs font-medium uppercase tracking-[0.18em] text-burgundy hover:text-espresso"
                    >
                      <span>Reserve with {artist.fullName.split(" ")[0]}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </article>
                </EditorialReveal>
              );
            })}
          </div>
        )}
      </section>

      <VisitJourney />

      {/* SECTION E — THE SANCTUARY */}
      <section className="relative flex min-h-[72vh] items-center overflow-hidden bg-espresso text-surface">
        <ParallaxFrame offset={38} className="absolute inset-0">
          <Image
            src={SANCTUARY_IMAGE}
            alt="Calm, sunlit salon interior"
            fill
            sizes="100vw"
            className="object-cover opacity-55"
          />
        </ParallaxFrame>
        <div className="pointer-events-none absolute inset-0 bg-espresso/45" />

        <div className="relative z-10 mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
          <EditorialReveal>
            <span className="editorial-label text-gold">04 · The Sanctuary</span>
            <h2 className="display-section mt-4 font-serif text-surface">
              A space to slow down.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-surface/85">
              {settings?.address
                ? `Located at ${settings.address} — designed with warm stone, natural daylight, and quiet one-on-one treatment suites.`
                : "Designed with warm stone, natural daylight, and quiet one-on-one treatment suites."}
            </p>
          </EditorialReveal>
        </div>
      </section>

      {/* SECTION F — BEAUTY ARCHIVE */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <div className="mb-12 flex flex-col justify-between gap-4 border-b border-sand pb-8 sm:flex-row sm:items-end">
          <div>
            <span className="editorial-label">05 · Beauty Archive</span>
            <EditorialLineReveal>
              <h2 className="display-section mt-3 font-serif text-espresso">
                Moments &amp; Textures
              </h2>
            </EditorialLineReveal>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-warmgrey">
            Select any frame to inspect in full screen. Use arrow keys or Escape to navigate.
          </p>
        </div>
        <BeautyArchive images={ARCHIVE_IMAGES} />
      </section>

      {/* SECTION G — FINAL BOOKING CTA (Editorial CTA Gallery Composition) */}
      <section className="relative overflow-hidden bg-burgundy text-surface">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
          <EditorialReveal>
            <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <span className="editorial-label text-gold">06 · Reservations</span>
                <h2 className="mt-4 font-serif text-4xl font-light leading-[0.98] tracking-tight text-surface sm:text-6xl lg:text-7xl">
                  Reserve your <span className="italic text-gold">quiet hour.</span>
                </h2>
                <p className="mt-6 max-w-xl text-sm leading-relaxed text-surface/80 sm:text-base">
                  Select your treatment, specialist, and preferred time online—with instant availability verified in real time.
                </p>
              </div>

              <div className="flex flex-col justify-between gap-6 border-t border-surface/20 pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                <ul className="space-y-2.5 text-xs uppercase tracking-[0.16em] text-surface/80">
                  <li className="flex items-center justify-between border-b border-surface/15 pb-2">
                    <span>Availability</span>
                    <span className="text-gold">Real-time slots</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-surface/15 pb-2">
                    <span>Confirmation</span>
                    <span className="text-gold">Instant SF reference</span>
                  </li>
                  <li className="flex items-center justify-between pb-1">
                    <span>Flexibility</span>
                    <span className="text-gold">2-hr reschedule &amp; cancel</span>
                  </li>
                </ul>

                <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                  <Link
                    href="/book"
                    className="group inline-flex items-center justify-between border border-surface bg-surface px-7 py-4 text-xs font-medium uppercase tracking-[0.2em] text-espresso transition-colors hover:bg-ivory"
                  >
                    <span>Book Your Appointment</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex items-center justify-center border border-surface/40 px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-surface transition-colors hover:bg-surface/10"
                  >
                    Explore Service Menu
                  </Link>
                </div>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </PublicShell>
  );
}
