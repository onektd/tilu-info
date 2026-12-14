import type { Metadata } from "next";
import { LunchBoard } from "@/components/LunchBoard/LunchBoard";

export const metadata: Metadata = {
  title: "Ruokalista — Tikkurilan lukio",
  description: "Tikkurilan lukion viikon ruokalista Kiosk-infonäytöille.",
};

export default function KioskMiscPage() {
  return <LunchBoard />;
}
