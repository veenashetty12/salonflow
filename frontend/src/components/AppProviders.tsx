"use client";

import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#FFFFFF",
            color: "#252321",
            border: "1px solid #E8E1D9",
          },
        }}
      />
    </MotionConfig>
  );
}
