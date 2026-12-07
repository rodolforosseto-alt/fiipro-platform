import type { Metadata } from "next";

import { CarteiraClient } from "@/features/carteira/CarteiraClient";

export const metadata: Metadata = {
  title: "Minha carteira",
  robots: { index: false, follow: false },
};

export default function CarteiraPage() {
  return <CarteiraClient />;
}
