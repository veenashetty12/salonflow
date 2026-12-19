"use client";

import { useEffect, useState } from "react";
import { publicApi } from "@/lib/api";
import type { SalonSettings } from "@/lib/types";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function PublicShell({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SalonSettings | null>(null);

  useEffect(() => {
    publicApi
      .getSettings()
      .then(setSettings)
      .catch(() => {
        // Fallback settings are handled gracefully in SiteHeader / SiteFooter
      });
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <SiteHeader salonName={settings?.salonName} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
    </div>
  );
}
