import type { Metadata } from "next";
import { INSTAGRAM_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL, YOUTUBE_URL } from "@/lib/site";

import { HeroSection } from "@/features/home/components/HeroSection";
import { StatsBand } from "@/features/home/components/StatsBand";
import { Rankings } from "@/features/home/components/Rankings";
import { HowItWorks } from "@/features/home/components/HowItWorks";
import { ChannelSection } from "@/features/home/components/ChannelSection";
import { CallToAction } from "@/features/home/components/CallToAction";
import { getFundos } from "@/features/fundos/services/fundos.service";
import { getUpcomingDividendos } from "@/features/dividendos/services/dividendos.service";
import { UpcomingDividends } from "@/features/dividendos/components/UpcomingDividends";

// Dados estruturados (Google): quem publica o site e onde mais encontrá-lo.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "pt-BR",
      description: SITE_DESCRIPTION,
    },
    {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      founder: { "@type": "Person", name: "Rodolfo Rosseto" },
      sameAs: [YOUTUBE_URL, INSTAGRAM_URL],
    },
  ],
};

// Dados mudam uma vez por dia (rotinas da manhã): a página é regenerada no máximo a cada 1 h.
// O admin também chama revalidatePath("/") ao ativar/desativar fundos.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: "FIIPro | Fundos imobiliários: cotações, dividendos e indicadores" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  // Página que define openGraph substitui o do layout por inteiro: por isso todos os campos aqui.
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "FIIPro",
    url: "/",
    title: "FIIPro | Fundos imobiliários: cotações, dividendos e indicadores",
    description: SITE_DESCRIPTION,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "FIIPro" }],
  },
};

export default async function Home(){

const [fundos, dividendos] = await Promise.all([
getFundos(),
getUpcomingDividendos(),
]);


return (

<div>

<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
/>

<HeroSection />


<StatsBand total={fundos.length} />


<Rankings fundos={fundos} />


<UpcomingDividends
dividendos={dividendos}
/>


<ChannelSection />


<HowItWorks />


<CallToAction />


</div>

)

}
