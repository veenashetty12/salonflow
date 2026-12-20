import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import { AppProviders } from "@/components/AppProviders";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SalonFlow — Modern Luxury Salon & Appointment Booking",
  description:
    "Discover professional salon experiences designed around you. Relax, refresh and feel your best.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-ivory text-charcoal font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
