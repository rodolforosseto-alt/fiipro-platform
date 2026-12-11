import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

import type { Metadata } from "next";
import { Bebas_Neue, Roboto, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { RegistrarCampanha } from "@/features/analytics/components/RegistrarCampanha";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, YOUTUBE_URL } from "@/lib/site";

import { BetaBanner }
from "@/components/layout/BetaBanner";

const bebas = Bebas_Neue({
  variable: "--font-bebas",
  subsets: ["latin"],
  weight: "400",
});

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "FIIPro | Fundos imobiliários: cotações, dividendos e indicadores",
    template: "%s | FIIPro",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Rodolfo Rosseto", url: YOUTUBE_URL }],
  // Canonical e og:url ficam em cada página: se ficassem aqui, todas herdariam o endereço da home.
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: SITE_NAME,
    title: "FIIPro | Fundos imobiliários: cotações, dividendos e indicadores",
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${bebas.variable} ${roboto.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">

  <AuthProvider>

  <RegistrarCampanha />

  <Header />

  <BetaBanner />

  <main className="flex-1">
    {children}
  </main>

  <Footer />

  </AuthProvider>

</body>
    </html>
  );
}
