"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { ImageMaskReveal } from "./motion/EditorialMotion";

export interface ArchiveImage {
  src: string;
  alt: string;
  caption: string;
  aspectClass: string;
}

export function BeautyArchive({ images }: { images: ArchiveImage[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((i) => (i === null ? null : (i + 1) % images.length));
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((i) => (i === null ? null : (i - 1 + images.length) % images.length));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, images.length]);

  if (images.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-end">
        {images.map((img, index) => {
          const colSpan =
            index % 4 === 0
              ? "md:col-span-5"
              : index % 4 === 1
                ? "md:col-span-3"
                : index % 4 === 2
                  ? "md:col-span-4"
                  : "md:col-span-6";
          return (
            <ImageMaskReveal key={img.src} delay={index * 0.06} className={colSpan}>
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                className="group block w-full text-left focus-visible:outline-none"
                aria-label={`Open gallery image: ${img.alt}`}
              >
                <div
                  className={`relative w-full overflow-hidden border border-sand bg-beige ${img.aspectClass}`}
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 40vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <p className="mt-2.5 flex items-center justify-between text-xs text-warmgrey">
                  <span>{img.caption}</span>
                  <span className="editorial-label text-[10px] opacity-0 transition-opacity group-hover:opacity-100">
                    View
                  </span>
                </p>
              </button>
            </ImageMaskReveal>
          );
        })}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Beauty Archive Lightbox"
            className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/95 p-4 backdrop-blur-sm"
            onClick={() => setActiveIndex(null)}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close viewer"
              className="absolute right-5 top-5 inline-flex h-11 w-11 items-center justify-center border border-white/20 text-surface hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex - 1 + images.length) % images.length);
              }}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 text-surface hover:bg-white/10 sm:inline-flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="relative max-h-[82vh] w-full max-w-4xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden border border-white/15 bg-espresso">
                <Image
                  src={images[activeIndex].src}
                  alt={images[activeIndex].alt}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-surface/80">
                <span>{images[activeIndex].caption}</span>
                <span className="font-mono">
                  {activeIndex + 1} / {images.length}
                </span>
              </div>
            </motion.div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex + 1) % images.length);
              }}
              aria-label="Next image"
              className="absolute right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 text-surface hover:bg-white/10 sm:inline-flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
