"use client";

import { useEffect, useState } from "react";
import { publicApi } from "@/lib/api";
import type { SalonSettings } from "@/lib/types";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { CursorHalo } from "./motion/Luxe";
import { ScrollProgressBar } from "./motion/EditorialMotion";

export function PublicShell({
  children,
  transparentHero = false,
  initialSettings = null,
}: {
  children: React.ReactNode;
  transparentHero?: boolean;
  initialSettings?: SalonSettings | null;
}) {
  const [settings, setSettings] = useState<SalonSettings | null>(initialSettings);

  useEffect(() => {
    if (initialSettings) {
      setSettings(initialSettings);
      return;
    }
    publicApi
      .getSettings()
      .then(setSettings)
      .catch(() => {});
  }, [initialSettings]);

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-espresso">
      <ScrollProgressBar />
      <CursorHalo />
      <SiteHeader salonName={settings?.salonName} transparentHero={transparentHero} />
      <main className={`flex-1 ${transparentHero ? "" : "pt-20"}`}>{children}</main>
      <SiteFooter settings={settings} />
    </div>
  );
}
