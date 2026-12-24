"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { publicApi } from "@/lib/api";
import type { SalonSettings } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import {
  EditorialLineReveal,
  EditorialReveal,
  HairlineReveal,
  ImageMaskReveal,
  ScrollScaleFrame,
} from "@/components/motion/EditorialMotion";

export default function AboutPage() {
  const [settings, setSettings] = useState<SalonSettings | null>(null);

  useEffect(() => {
    publicApi.getSettings().then(setSettings).catch(() => {});
  }, []);

  return (
    <PublicShell initialSettings={settings}>
      <section className="border-b border-sand bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-24">
          <EditorialReveal>
            <span className="editorial-label">The Experience</span>
          </EditorialReveal>
          <EditorialLineReveal delay={0.06}>
            <h1 className="display-section mt-3 max-w-3xl font-serif text-espresso">
              Quiet luxury, crafted around personal care.
            </h1>
          </EditorialLineReveal>
          <EditorialReveal delay={0.14}>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-warmgrey">
              {settings?.description ||
                "SalonFlow was founded on a simple belief: a salon visit should feel restorative, unhurried, and deeply personal."}
            </p>
          </EditorialReveal>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-start gap-14 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-24">
        <div className="lg:col-span-6">
          <ImageMaskReveal>
            <ScrollScaleFrame className="border border-sand bg-beige">
              <div className="relative aspect-[4/5] w-full">
                <Image
                  src="https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1000&q=85"
                  alt="SalonFlow studio atmosphere"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </ScrollScaleFrame>
          </ImageMaskReveal>
        </div>

        <div className="space-y-6 lg:sticky lg:top-28 lg:col-span-6 lg:pl-6">
          <EditorialReveal>
            <span className="editorial-label text-gold">Our Philosophy</span>
            <h2 className="display-section mt-3 font-serif text-espresso">
              A sanctuary for hair, skin, and stillness.
            </h2>
          </EditorialReveal>
          <HairlineReveal />
          <EditorialReveal delay={0.1}>
            <p className="text-base leading-relaxed text-warmgrey">
              Our studio brings together senior hair stylists, holistic estheticians, and nail specialists in a calm, sunlit space. We prioritize clean, botanical-forward formulations and unhurried one-on-one consultations.
            </p>
          </EditorialReveal>
          <EditorialReveal delay={0.18}>
            <p className="text-base leading-relaxed text-warmgrey">
              Whether you visit for a tailored cut, a barrier-renewing facial, or a quiet afternoon manicure, every appointment is paced with care—and booked effortlessly online.
            </p>
          </EditorialReveal>
          <HairlineReveal delay={0.1} />
          <EditorialReveal delay={0.25}>
            <div className="pt-2">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 bg-burgundy px-7 py-4 text-xs font-medium uppercase tracking-[0.2em] text-surface transition-colors hover:bg-burgundy-hover"
              >
                <span>Reserve Your Visit</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </PublicShell>
  );
}
