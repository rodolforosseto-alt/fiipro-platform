import type { Metadata } from "next";

import { MinhaContaClient } from "@/features/auth/MinhaContaClient";

export const metadata: Metadata = {
  title: "Minha conta",
  robots: { index: false, follow: false },
};

export default function MinhaContaPage() {
  return <MinhaContaClient />;
}
