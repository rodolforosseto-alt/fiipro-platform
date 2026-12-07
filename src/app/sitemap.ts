// Mapa do site para o Google: páginas fixas + uma página por fundo ativo.
import type { MetadataRoute } from "next";

import { supabase } from "@/lib/supabase";
import { SITE_URL } from "@/lib/site";

// Fundos entram e saem pelo admin: o mapa é refeito no máximo a cada 1 h.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixas: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/fundos`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/rankings`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/calculadora`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/comece-aqui`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/glossario`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/contato`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/feedback`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacidade`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${SITE_URL}/termos`, changeFrequency: "yearly", priority: 0.1 },
  ];

  const { data, error } = await supabase
    .from("fundos")
    .select("ticker, ultima_atualizacao")
    .eq("ativo", true)
    .order("ticker");

  if (error) {
    // Sem os fundos, ainda devolve as páginas fixas (melhor do que um mapa quebrado).
    console.error("sitemap: erro buscando fundos", error);
    return fixas;
  }

  const fundos: MetadataRoute.Sitemap = (data ?? []).map((f: { ticker: string; ultima_atualizacao: string | null }) => ({
    url: `${SITE_URL}/fundos/${f.ticker}`,
    lastModified: f.ultima_atualizacao ? new Date(f.ultima_atualizacao) : undefined,
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  return [...fixas, ...fundos];
}
