import Image from "next/image";
import Link from "next/link";
import { PublicShell } from "@/components/PublicShell";

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="border-b border-sand bg-beige/40">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
            Our Story
          </span>
          <h1 className="mt-2 max-w-2xl font-serif text-3xl font-semibold text-charcoal sm:text-5xl">
            Quiet Luxury, Crafted Around Personal Care
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-warmgrey">
            SalonFlow was founded on a simple belief: a salon visit should feel restorative, unhurried, and deeply personal—from the moment you reserve online to the moment you step out.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-sand bg-beige shadow-card">
            <Image
              src="https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1000&q=80"
              alt="SalonFlow stylist studio"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
        <div className="space-y-5 lg:col-span-6">
          <h2 className="font-serif text-3xl font-semibold text-charcoal">
            A Sanctuary for Hair, Skin &amp; Nails
          </h2>
          <p className="text-sm leading-relaxed text-warmgrey sm:text-base">
            Our studio brings together seasoned hair stylists, holistic estheticians, and nail specialists in a calm, sunlit space. We partner exclusively with clean, botanical-forward formulations that respect both your wellbeing and the environment.
          </p>
          <p className="text-sm leading-relaxed text-warmgrey sm:text-base">
            Whether you are visiting for a tailored haircut, a barrier-renewing facial, or a quiet afternoon manicure, every appointment is thoughtfully paced so you never feel rushed.
          </p>
          <div className="pt-2">
            <Link
              href="/book"
              className="inline-block rounded-md bg-rose px-6 py-3 text-sm font-medium text-white hover:bg-rose-hover"
            >
              Book Your Visit
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
