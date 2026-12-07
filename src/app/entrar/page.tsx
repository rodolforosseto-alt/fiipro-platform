import type { Metadata } from "next";

import { EntrarClient } from "@/features/auth/EntrarClient";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entre no FIIPro para salvar seus fundos favoritos.",
  robots: { index: false, follow: true },
};

export default function EntrarPage() {
  return <EntrarClient />;
}
