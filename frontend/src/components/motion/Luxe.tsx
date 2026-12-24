"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { formatCurrency } from "@/lib/api";
import type { SalonService } from "@/lib/types";

const EASE = [0.76, 0, 0.24, 1] as const;

export function IntroCurtain({ name }: { name: string }) {
  const reduced = useReducedMotion();
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("intro")) return;
    } catch {}
    setShow(true);
    const t = setTimeout(() => {
      setShow(false);
      try { sessionStorage.setItem("intro", "1"); } catch {}
    }, 1500);
    return () => clearTimeout(t);
  }, []);
  if (reduced) return null;
  return (
    <AnimatePresence>
      {show && (
        <motion.div aria-hidden="true" exit={{ y: "-100%" }} transition={{ duration: 0.9, ease: EASE }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-burgundy text-surface">
          <motion.span initial={{ opacity: 0, letterSpacing: "0.6em" }} animate={{ opacity: 1, letterSpacing: "0.14em" }}
            transition={{ duration: 1.1 }} className="font-serif text-4xl uppercase sm:text-6xl">{name}</motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CursorHalo() {
  const reduced = useReducedMotion();
  const [on, setOn] = useState(false);
  const [big, setBig] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 350, damping: 32 });
  const sy = useSpring(y, { stiffness: 350, damping: 32 });
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    setOn(true);
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setBig(Boolean((e.target as Element).closest?.("a,button")));
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);
  if (!on || reduced) return null;
  return (
    <motion.div aria-hidden="true" style={{ x: sx, y: sy }} className="pointer-events-none fixed left-0 top-0 z-[60]">
      <motion.div animate={{ scale: big ? 2.2 : 1 }} className="-ml-4 -mt-4 h-8 w-8 rounded-full border border-gold mix-blend-difference" />
    </motion.div>
  );
}

export function KineticType() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const left = useTransform(scrollYProgress, [0, 1], ["0%", "-35%"]);
  const right = useTransform(scrollYProgress, [0, 1], ["-35%", "0%"]);
  const line = "whitespace-nowrap font-serif text-[16vw] font-light leading-none";
  return (
    <div ref={ref} aria-hidden="true" className="overflow-hidden py-16 text-burgundy">
      <motion.p style={{ x: reduced ? 0 : left }} className={line}>Hair, skin, nails, hair, skin</motion.p>
      <motion.p style={{ x: reduced ? 0 : right }} className={`${line} italic text-rose`}>slow down, stay a while, slow down</motion.p>
    </div>
  );
}

const STEPS = [
  ["Arrive", "Settle in and tell us what you have in mind."],
  ["Consult", "Your specialist looks at your hair or skin and agrees a plan with you."],
  ["Treatment", "One-on-one time, without rushing."],
  ["Take home", "Leave with simple aftercare advice and book your next visit."],
];

export function VisitJourney() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["0vw", "-170vw"]);
  const cards = STEPS.map(([title, text], i) => (
    <article key={title} className="flex h-[60vh] w-full shrink-0 flex-col justify-between border border-surface/20 p-8 md:w-[65vw]">
      <span className="font-serif text-8xl text-gold">{i + 1}</span>
      <div>
        <h3 className="font-serif text-5xl md:text-7xl">{title}</h3>
        <p className="mt-4 max-w-md text-surface/75">{text}</p>
      </div>
    </article>
  ));
  return (
    <>
      <section className={`bg-espresso px-4 py-16 text-surface ${reduced ? "" : "md:hidden"}`}>
        <h2 className="display-section mb-8 font-serif">How your visit unfolds</h2>
        <div className="space-y-4">{cards}</div>
      </section>
      {!reduced && (
        <section ref={ref} className="relative hidden h-[320vh] bg-espresso text-surface md:block">
          <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden pt-16">
            <h2 className="display-section mb-8 px-10 font-serif">How your visit unfolds</h2>
            <motion.div style={{ x }} className="flex w-max gap-8 px-10">{cards}</motion.div>
          </div>
        </section>
      )}
    </>
  );
}

const TIMES = [["Under an hour", 59], ["Up to 90 minutes", 90], ["No rush", 9999]] as const;

export function RitualFinder({ services, currency }: { services: SalonService[]; currency: string }) {
  const [category, setCategory] = useState("");
  const [minutes, setMinutes] = useState(9999);
  if (!services.length) return null;
  const categories = Array.from(new Set(services.map((s) => s.categoryName)));
  const matches = services
    .filter((s) => (!category || s.categoryName === category) && s.durationMinutes <= minutes)
    .slice(0, 3);
  const chip = (active: boolean) =>
    `rounded-full border px-5 py-2.5 text-sm transition-colors ${active ? "border-burgundy bg-burgundy text-surface" : "border-sand hover:border-burgundy"}`;
  return (
    <section className="mx-auto max-w-5xl px-4 py-20">
      <h2 className="display-section font-serif">Find your treatment</h2>
      <div className="mt-8 flex flex-wrap gap-2">
        {["", ...categories].map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={chip(category === c)}>{c || "Anything"}</button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {TIMES.map(([label, m]) => (
          <button key={label} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)} className={chip(minutes === m)}>{label}</button>
        ))}
      </div>
      <motion.ul layout className="mt-8 divide-y divide-sand border-y border-sand">
        <AnimatePresence mode="popLayout">
          {matches.map((s) => (
            <motion.li layout key={s.id} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <Link href={`/book?serviceId=${s.id}`} className="flex items-baseline justify-between gap-4 py-5 hover:text-burgundy">
                <span className="font-serif text-2xl">{s.name}</span>
                <span className="text-sm">{s.durationMinutes} min, {formatCurrency(s.price, currency)}. Book</span>
              </Link>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      {!matches.length && <p className="mt-4 text-sm text-warmgrey">Nothing fits that time. Try a longer slot.</p>}
    </section>
  );
}

/**
 * Single signature 3D botanical/apothecary emblem for the hero campaign.
 * Reacts gently to pointer tilt with full prefers-reduced-motion fallback.
 */
export function LuxuryEmblem3D({ label = "Atelier Edition" }: { label?: string }) {
  const reduced = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const springRx = useSpring(rx, { stiffness: 140, damping: 18 });
  const springRy = useSpring(ry, { stiffness: 140, damping: 18 });

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rx.set(-py * 14);
    ry.set(px * 16);
  }

  function handlePointerLeave() {
    rx.set(0);
    ry.set(0);
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: 900 }}
      className="relative flex items-center justify-center py-2"
      aria-hidden="true"
    >
      <motion.div
        style={reduced ? undefined : { rotateX: springRx, rotateY: springRy, transformStyle: "preserve-3d" }}
        className="relative flex h-44 w-44 items-center justify-center rounded-full border border-gold/40 bg-gradient-to-br from-surface/15 via-gold/10 to-espresso/60 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)] backdrop-blur-md"
      >
        <div
          style={{ transform: "translateZ(18px)" }}
          className="absolute inset-3 rounded-full border border-white/20"
        />
        <div
          style={{ transform: "translateZ(34px)" }}
          className="relative flex flex-col items-center text-center"
        >
          <svg
            viewBox="0 0 64 64"
            className="h-14 w-14 text-gold drop-shadow-[0_8px_16px_rgba(181,154,106,0.35)]"
            fill="none"
          >
            <defs>
              <linearGradient id="gold3d" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E6D2A2" />
                <stop offset="50%" stopColor="#B59A6A" />
                <stop offset="100%" stopColor="#7C6338" />
              </linearGradient>
            </defs>
            <rect x="24" y="10" width="16" height="8" rx="2" stroke="url(#gold3d)" strokeWidth="1.6" />
            <path
              d="M22 22C22 19.8 23.8 18 26 18H38C40.2 18 42 19.8 42 22V48C42 51.3 39.3 54 36 54H28C24.7 54 22 51.3 22 48V22Z"
              fill="url(#gold3d)"
              fillOpacity="0.18"
              stroke="url(#gold3d)"
              strokeWidth="1.6"
            />
            <path d="M27 32C30 29 34 29 37 32" stroke="url(#gold3d)" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="32" cy="40" r="3" fill="url(#gold3d)" />
          </svg>
          <span className="mt-2 font-mono text-[9px] uppercase tracking-[0.26em] text-surface/80">
            {label}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
