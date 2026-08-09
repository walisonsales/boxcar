import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Box Car — Estética Automotiva em Rio Branco - AC",
    template: "%s · Box Car",
  },
  description:
    "Estética automotiva premium em Rio Branco - AC. Lavagem detalhada, polimento, vitrificação, PPF, higienização e mais. Agende online.",
  keywords: [
    "estética automotiva",
    "Rio Branco",
    "AC",
    "lavagem detalhada",
    "polimento",
    "vitrificação",
    "PPF",
    "higienização",
  ],
  icons: {
    icon: "/icon.png",
  },
  openGraph: {
    title: "Box Car — Estética Automotiva",
    description:
      "Agende online serviços de estética automotiva em Rio Branco - AC.",
    type: "website",
    locale: "pt_BR",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${barlow.variable} ${barlowCondensed.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ink text-bone">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
