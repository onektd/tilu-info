import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { KioskFadeInOverlay } from "@/components/KioskFadeInOverlay";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["600", "700"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Tikkurilan lukio — Tilu Info",
  description:
    "Bilingual (FI/EN) info display and academic year calendar for Tikkurilan lukio kiosk screens and students.",
  manifest: "/favify-icons/assets/site.webmanifest",
  appleWebApp: {
    title: "Tilu Info",
  },
  icons: {
    icon: [
      { url: "/favify-icons/assets/favicon.ico", sizes: "48x48" },
      { url: "/favify-icons/assets/favicon.svg", type: "image/svg+xml" },
      {
        url: "/favify-icons/assets/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: "/favify-icons/assets/favicon-16x16.png",
        sizes: "16x16",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/favify-icons/assets/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
      "max-video-preview": -1,
      "max-image-preview": "none",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F4F6F9",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fi"
      className={`${plusJakarta.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var q=new URLSearchParams(window.location.search);var p=q.get("fadein");if(p){var v=p.trim().toLowerCase();if(v==="true"||v==="1"){document.documentElement.setAttribute("data-fadein","pending")}}var b=parseInt((q.get("border")||"").trim(),10);if(isFinite(b)&&b>0){document.documentElement.style.setProperty("--kiosk-safe-border",Math.min(b,240)+"px")}}catch(e){}})()`,
          }}
        />
      </head>
      <body>
        <Suspense fallback={null}>
          <KioskFadeInOverlay />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
