"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { formatCurrency, publicApi } from "@/lib/api";
import type { SalonService, SalonSettings, ServiceCategory, StaffMember } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import {
  EditorialLineReveal,
  EditorialReveal,
  ImageMaskReveal,
} from "@/components/motion/EditorialMotion";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1000&q=80";

export default function ServicesPage() {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<SalonService[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [settings, setSettings] = useState<SalonSettings | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      publicApi.getCategories(),
      publicApi.getServices(),
      publicApi.getStaff().catch(() => []),
      publicApi.getSettings().catch(() => null),
    ])
      .then(([cats, svcs, staffList, s]) => {
        setCategories(cats);
        setServices(svcs);
        setStaff(staffList);
        setSettings(s);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to load services.");
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredServices = useMemo(() => {
    if (selectedSlug === "all") return services;
    return services.filter((s) => s.categorySlug === selectedSlug);
  }, [services, selectedSlug]);

  const countsBySlug = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of services) {
      counts.set(s.categorySlug, (counts.get(s.categorySlug) ?? 0) + 1);
    }
    return counts;
  }, [services]);

  const currencyCode = settings?.currencyCode || "USD";

  function specialistsForService(serviceId: number): string[] {
    return staff
      .filter((member) => member.serviceIds?.includes(serviceId))
      .map((member) => member.fullName);
  }

  return (
    <PublicShell initialSettings={settings}>
      <section className="border-b border-sand bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <EditorialReveal>
            <span className="editorial-label">Curated Treatments</span>
          </EditorialReveal>
          <EditorialLineReveal delay={0.06}>
            <h1 className="display-section mt-3 font-serif text-espresso">
              Services &amp; Rituals
            </h1>
          </EditorialLineReveal>
          <EditorialReveal delay={0.12}>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-warmgrey">
              Every treatment is tailored around your hair, skin, and personal rhythm, beginning with a thoughtful consultation.
            </p>
          </EditorialReveal>
        </div>
      </section>

      {/* Sticky Category Index Bar */}
      <div className="sticky top-20 z-30 border-b border-sand bg-ivory/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-10">
          <div
            role="tablist"
            aria-label="Service categories"
            className="flex flex-wrap items-center gap-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedSlug === "all"}
              onClick={() => setSelectedSlug("all")}
              className={`border px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                selectedSlug === "all"
                  ? "border-burgundy bg-burgundy text-surface"
                  : "border-sand bg-surface text-espresso hover:border-espresso"
              }`}
            >
              All Rituals ({services.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedSlug === cat.slug}
                onClick={() => setSelectedSlug(cat.slug)}
                className={`border px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                  selectedSlug === cat.slug
                    ? "border-burgundy bg-burgundy text-surface"
                    : "border-sand bg-surface text-espresso hover:border-espresso"
                }`}
              >
                {cat.name} ({countsBySlug.get(cat.slug) ?? 0})
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
        {loading ? (
          <div className="space-y-12">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 animate-pulse border border-sand bg-beige/60" />
            ))}
          </div>
        ) : error ? (
          <div className="border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            {error}
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="border border-sand bg-surface p-12 text-center">
            <h2 className="font-serif text-2xl text-espresso">
              No active services in this category
            </h2>
            <p className="mt-2 text-sm text-warmgrey">
              Select another category or view our complete menu of treatments.
            </p>
            {selectedSlug !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedSlug("all")}
                className="mt-6 border border-burgundy px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-burgundy hover:bg-burgundy hover:text-surface"
              >
                Show All Rituals
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-sand border-b border-sand">
            {filteredServices.map((service, idx) => {
              const specialists = specialistsForService(service.id);
              const num = String(idx + 1).padStart(2, "0");
              const reversed = idx % 2 === 1;

              return (
                <EditorialReveal key={service.id} delay={(idx % 3) * 0.04}>
                  <article className="group grid items-center gap-8 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
                    <div className={`lg:col-span-5 ${reversed ? "lg:order-2" : ""}`}>
                      <ImageMaskReveal>
                        <div className="relative aspect-[16/10] w-full overflow-hidden border border-sand bg-beige">
                          <Image
                            src={service.imageUrl || FALLBACK_IMAGE}
                            alt={service.name}
                            fill
                            sizes="(max-width: 1024px) 100vw, 42vw"
                            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                          />
                        </div>
                      </ImageMaskReveal>
                    </div>

                    <div className={`lg:col-span-7 ${reversed ? "lg:order-1" : ""}`}>
                      <div className="flex items-baseline justify-between gap-4 border-b border-sand pb-4">
                        <div className="flex items-baseline gap-4">
                          <span className="font-mono text-xs text-gold">{num}</span>
                          <div>
                            <span className="editorial-label text-[10px]">
                              {service.categoryName}
                            </span>
                            <h2 className="mt-1 font-serif text-3xl text-espresso sm:text-4xl">
                              {service.name}
                            </h2>
                          </div>
                        </div>
                        <span className="shrink-0 font-serif text-2xl text-espresso">
                          {formatCurrency(service.price, currencyCode)}
                        </span>
                      </div>

                      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-warmgrey sm:text-base">
                        {service.description}
                      </p>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4 text-xs text-warmgrey">
                          <span className="inline-flex items-center gap-1.5 border border-sand bg-surface px-3 py-1.5">
                            <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                            {service.durationMinutes} min
                          </span>
                          {specialists.length > 0 && (
                            <span className="text-xs text-warmgrey">
                              Specialists:{" "}
                              <strong className="font-medium text-espresso">
                                {specialists.join(", ")}
                              </strong>
                            </span>
                          )}
                        </div>

                        <Link
                          href={`/book?serviceId=${service.id}`}
                          className="inline-flex items-center gap-2 border border-burgundy bg-burgundy px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-surface transition-colors hover:bg-burgundy-hover"
                        >
                          <span>Book Ritual</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </EditorialReveal>
              );
            })}
          </div>
        )}
      </section>
    </PublicShell>
  );
}
