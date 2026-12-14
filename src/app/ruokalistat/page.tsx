import type { Metadata } from "next";
import { RuokalistatPage } from "@/components/RuokalistatPage/RuokalistatPage";

export const metadata: Metadata = {
  title: "Ruokalistat — Tikkurilan lukio",
  description: "Tikkurilan lukion viikon ruokalista.",
};

export default function RuokalistatRoute() {
  return <RuokalistatPage />;
}
