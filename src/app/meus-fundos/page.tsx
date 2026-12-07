import type { Metadata } from "next";

import { MeusFundosClient } from "@/features/favoritos/MeusFundosClient";

export const metadata: Metadata = {
  title: "Meus fundos",
  robots: { index: false, follow: false },
};

export default function MeusFundosPage() {
  return <MeusFundosClient />;
}
