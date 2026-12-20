import Image from "next/image";
import Link from "next/link";
import { Clock } from "lucide-react";
import type { SalonService } from "@/lib/types";
import { formatCurrency } from "@/lib/api";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80";

export function ServiceCard({ service }: { service: SalonService }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-sand bg-white shadow-subtle transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-beige">
        <Image
          src={service.imageUrl || FALLBACK_IMAGE}
          alt={service.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-sage">
            {service.categoryName}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-warmgrey">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {service.durationMinutes} min
          </span>
        </div>

        <h3 className="mt-2 font-serif text-xl font-medium text-charcoal">
          {service.name}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-warmgrey">
          {service.description}
        </p>

        <div className="mt-6 flex items-center justify-between border-t border-sand pt-4">
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-warmgrey">
              Starting from
            </span>
            <span className="font-serif text-lg font-semibold text-charcoal">
              {formatCurrency(service.price)}
            </span>
          </div>
          <Link
            href={`/book?serviceId=${service.id}`}
            className="rounded-md bg-rose px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-hover active:scale-[0.98]"
          >
            Book Now
          </Link>
        </div>
      </div>
    </article>
  );
}
