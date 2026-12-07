import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Tikkurilan lukio — Lukuvuosikalenteri",
  description:
    "Tikkurilan lukion lukuvuosikalenteri Anthias-infonäytöille ja opiskelijoille.",
  icons: {
    icon: "https://ktd.one/assets/favicon.ico",
    shortcut: "https://ktd.one/assets/favicon.ico",
  },
  robots: {
    index: false,
    follow: false,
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
    <html lang="fi" className={poppins.variable}>
      <body>{children}</body>
    </html>
  );
}
