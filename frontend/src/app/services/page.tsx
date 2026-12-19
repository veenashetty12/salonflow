"use client";

import { useEffect, useMemo, useState } from "react";
import { publicApi } from "@/lib/api";
import type { SalonService, ServiceCategory } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { ServiceCard } from "@/components/ServiceCard";

export default function ServicesPage() {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<SalonService[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([publicApi.getCategories(), publicApi.getServices()])
      .then(([cats, svcs]) => {
        setCategories(cats);
        setServices(svcs);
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

  return (
    <PublicShell>
      <section className="border-b border-sand bg-beige/40">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
            Service Menu
          </span>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-5xl">
            Treatments &amp; Pricing
          </h1>
          <p className="mt-3 max-w-2xl text-base text-warmgrey">
            Explore our curated hair, skin, and nail rituals. Every treatment includes a personal consultation and tailored aftercare guidance.
          </p>

          {/* Category filter pills */}
          <div
            role="tablist"
            aria-label="Service categories"
            className="mt-8 flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedSlug === "all"}
              onClick={() => setSelectedSlug("all")}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                selectedSlug === "all"
                  ? "border-rose bg-rose text-white"
                  : "border-sand bg-white text-charcoal hover:bg-beige"
              }`}
            >
              All Services
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedSlug === cat.slug}
                onClick={() => setSelectedSlug(cat.slug)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                  selectedSlug === cat.slug
                    ? "border-rose bg-rose text-white"
                    : "border-sand bg-white text-charcoal hover:bg-beige"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-lg border border-sand bg-beige/50"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            {error}
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="rounded-lg border border-sand bg-white p-12 text-center">
            <h2 className="font-serif text-xl font-medium text-charcoal">
              No active services in this category
            </h2>
            <p className="mt-2 text-sm text-warmgrey">
              Please select another category or check back soon for new seasonal treatments.
            </p>
            {selectedSlug !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedSlug("all")}
                className="mt-6 rounded-md border border-sand bg-beige px-5 py-2.5 text-sm font-medium text-charcoal hover:bg-sand/50"
              >
                Show All Services
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </section>
    </PublicShell>
  );
}
