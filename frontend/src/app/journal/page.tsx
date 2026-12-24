import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import {
  EditorialLineReveal,
  EditorialReveal,
  ImageMaskReveal,
  ScrollScaleFrame,
} from "@/components/motion/EditorialMotion";

const EDITORIAL_GUIDES = [
  {
    number: "01",
    category: "Hair Care",
    title: "Preparing Hair for Restorative Botanical Treatments",
    excerpt:
      "Arriving with dry, lightly brushed hair without heavy styling oils allows botanical conditioners and keratin infusions to penetrate the cuticle evenly.",
    image:
      "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80",
    alt: "Soft natural light in hair care studio",
  },
  {
    number: "02",
    category: "Skin Rituals",
    title: "Post-Facial Barrier Care: The First 48 Hours",
    excerpt:
      "After lymphatic sculpting or enzymatic exfoliation, keep your routine minimal—focus on gentle hydration, mineral sunscreen, and avoiding active retinoids for two evenings.",
    image:
      "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=80",
    alt: "Calm skincare treatment room",
  },
  {
    number: "03",
    category: "Nail Care",
    title: "Why Cuticle Health Defines a Long-Lasting Manicure",
    excerpt:
      "Clean, unhurried cuticle refinement paired with daily botanical oil prevents lifting and keeps minimalist gel finishes looking crisp for weeks.",
    image:
      "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=80",
    alt: "Minimalist manicure preparation",
  },
];

export default function JournalPage() {
  return (
    <PublicShell>
      <section className="border-b border-sand bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <EditorialReveal>
            <span className="editorial-label">Editorial Notes</span>
          </EditorialReveal>
          <EditorialLineReveal delay={0.06}>
            <h1 className="display-section mt-3 font-serif text-espresso">
              The Care Journal
            </h1>
          </EditorialLineReveal>
          <EditorialReveal delay={0.12}>
            <p className="mt-4 max-w-2xl text-base text-warmgrey">
              Practical preparation and aftercare notes to help you get the most from every hair, skin, and nail ritual.
            </p>
          </EditorialReveal>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="space-y-16">
          {EDITORIAL_GUIDES.map((guide, idx) => (
            <EditorialReveal key={guide.number}>
              <article className="grid items-center gap-10 border-b border-sand pb-16 lg:grid-cols-12">
                <div className={`lg:col-span-5 ${idx % 2 === 1 ? "lg:order-2" : ""}`}>
                  <ImageMaskReveal>
                    <ScrollScaleFrame className="border border-sand bg-beige">
                      <div className="relative aspect-[4/3] w-full">
                        <Image
                          src={guide.image}
                          alt={guide.alt}
                          fill
                          sizes="(max-width: 1024px) 100vw, 40vw"
                          className="object-cover"
                        />
                      </div>
                    </ScrollScaleFrame>
                  </ImageMaskReveal>
                </div>

                <div className="space-y-4 lg:col-span-7 lg:px-6">
                  <span className="editorial-label text-gold">
                    {guide.number} · {guide.category}
                  </span>
                  <h2 className="font-serif text-3xl text-espresso sm:text-4xl">
                    {guide.title}
                  </h2>
                  <p className="max-w-xl text-base leading-relaxed text-warmgrey">
                    {guide.excerpt}
                  </p>
                  <div className="pt-2">
                    <Link
                      href="/book"
                      className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-burgundy hover:text-espresso"
                    >
                      <span>Book a Consultation</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            </EditorialReveal>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
