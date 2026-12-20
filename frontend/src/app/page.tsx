"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Award, HeartHandshake, Leaf, Sparkles } from "lucide-react";
import { publicApi } from "@/lib/api";
import type { SalonService, SalonSettings } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { ServiceCard } from "@/components/ServiceCard";

const WHY_CHOOSE_US = [
  {
    title: "Experienced Professionals",
    description:
      "Our senior stylists and estheticians bring years of editorial and clinical expertise to every appointment.",
    Icon: Award,
  },
  {
    title: "Quality Botanical Products",
    description:
      "We curate gentle, high-performing formulations free from harsh sulfates, parabens, and synthetic dyes.",
    Icon: Leaf,
  },
  {
    title: "Personalized Service",
    description:
      "Every visit begins with a thoughtful consultation tailored to your hair texture, skin goals, and lifestyle.",
    Icon: HeartHandshake,
  },
  {
    title: "Comfortable Environment",
    description:
      "Designed as a quiet sanctuary with warm lighting, calm acoustics, and unhurried one-on-one care.",
    Icon: Sparkles,
  },
];

const GALLERY_IMAGES = [
  {
    src: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80",
    alt: "Minimalist salon styling station with warm natural light",
  },
  {
    src: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80",
    alt: "Relaxing facial treatment room in neutral tones",
  },
  {
    src: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=800&q=80",
    alt: "Signature blowout and hair styling session",
  },
  {
    src: "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?auto=format&fit=crop&w=800&q=80",
    alt: "Serene manicure and pedicure lounge",
  },
];

export default function HomePage() {
  const [featuredServices, setFeaturedServices] = useState<SalonService[]>([]);
  const [settings, setSettings] = useState<SalonSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      publicApi.getServices().catch(() => []),
      publicApi.getSettings().catch(() => null),
    ])
      .then(([services, s]) => {
        const featured = services.filter((item) => item.featured);
        setFeaturedServices((featured.length > 0 ? featured : services).slice(0, 4));
        setSettings(s);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicShell>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-sand bg-beige/40">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-block text-xs font-medium uppercase tracking-[0.2em] text-sage">
              Modern Luxury Salon
            </span>
            <h1 className="font-serif text-4xl font-semibold leading-[1.12] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
              {settings?.tagline || "Your Beauty, Your Moment."}
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-warmgrey sm:text-lg">
              {settings?.description ||
                "Discover professional salon experiences designed around you. Relax, refresh and feel your best."}
            </p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <Link
                href="/book"
                className="inline-flex items-center justify-center rounded-md bg-rose px-7 py-3.5 text-sm font-medium text-white transition-colors hover:bg-rose-hover"
              >
                Book an Appointment
              </Link>
              <Link
                href="/services"
                className="inline-flex items-center justify-center rounded-md border border-sand bg-white px-7 py-3.5 text-sm font-medium text-charcoal transition-colors hover:bg-beige"
              >
                Explore Services
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="relative aspect-[4/3] overflow-hidden rounded-lg border border-sand bg-beige shadow-card lg:aspect-[5/4]"
            >
              <Image
                src="https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=85"
                alt="Warm, sunlit luxury salon interior"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Services Preview */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
              Curated Menu
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
              Signature Services
            </h2>
          </div>
          <Link
            href="/services"
            className="text-sm font-medium text-charcoal underline decoration-rose/70 underline-offset-4 hover:text-rose"
          >
            View all services
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-96 animate-pulse rounded-lg border border-sand bg-beige/50"
              />
            ))}
          </div>
        ) : featuredServices.length === 0 ? (
          <div className="mt-10 rounded-lg border border-sand bg-white p-10 text-center">
            <p className="text-sm text-warmgrey">
              Our service menu is currently being updated. Please check back shortly or contact us directly.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredServices.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </section>

      {/* Why Choose Us */}
      <section className="border-y border-sand bg-beige/50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-xl">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
              The SalonFlow Standard
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
              Thoughtful Care in Every Detail
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_US.map(({ title, description, Icon }) => (
              <div
                key={title}
                className="rounded-lg border border-sand bg-white p-6 shadow-subtle"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-rose-light text-rose">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-serif text-lg font-medium text-charcoal">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-warmgrey">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="text-center">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
            Our Sanctuary
          </span>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
            Inside SalonFlow
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {GALLERY_IMAGES.map((img) => (
            <div
              key={img.src}
              className="relative aspect-[3/4] overflow-hidden rounded-lg border border-sand bg-beige"
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="border-t border-sand bg-charcoal text-ivory">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:py-20">
          <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
            Ready for Your Next Appointment?
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-ivory/80 sm:text-base">
            Select your preferred treatment and reserve a time that fits your schedule—no phone call required.
          </p>
          <Link
            href="/book"
            className="mt-8 rounded-md bg-rose px-8 py-3.5 text-sm font-medium text-white transition-colors hover:bg-rose-hover"
          >
            Book Now
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
