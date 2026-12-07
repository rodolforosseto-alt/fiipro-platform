import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { getFundoByTicker } from "@/features/fundos/services/fundos.service";
import { getDividendosByFundo } from "@/features/dividendos/services/dividendos.service";
import { getCotacoesByFundo } from "@/features/cotacoes/services/cotacoes.service";
import { RegistrarAcesso } from "@/features/analytics/components/RegistrarAcesso";

import { FundHeader } from "@/features/fundos/components/FundHeader";
import { FundActions } from "@/features/fundos/components/FundActions";
import { FundInformation } from "@/features/fundos/components/FundInformation";
import { FundOverview } from "@/features/fundos/components/FundOverview";
import { FundIndicators } from "@/features/fundos/components/FundIndicators";
import { FundDividendSection } from "@/features/fundos/components/FundDividendSection";
import { FundMarketSection } from "@/features/fundos/components/FundMarketSection";
import { FundDataAlert } from "@/features/fundos/components/FundDataAlert";
import { FundSummary } from "@/features/fundos/components/FundSummary";

import { alertasDoFundo, hojeBrasilia } from "@/lib/fund-calcs";
import { formatDecimal, formatDividend, formatPercent } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";

// Dados mudam uma vez por dia: a página fica em cache e é regenerada no máximo a cada 1 h.
// O acesso é contado pelo navegador (RegistrarAcesso), não na renderização.
export const revalidate = 3600;

// generateMetadata e a página pedem o mesmo fundo: cache() faz uma consulta só por requisição.
const carregarFundo = cache(getFundoByTicker);

interface Props {
  params: Promise<{
    ticker: string;
  }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ticker } = await params;
  const fundo = await carregarFundo(ticker);

  if (!fundo) {
    return { title: "Fundo não encontrado", robots: { index: false, follow: true } };
  }

  const path = `/fundos/${fundo.ticker}`;
  const title = `${fundo.ticker}: cotação, dividendos e DY`;
  const description = descricaoDoFundo(fundo);

  return {
    title,
    description,
    alternates: { canonical: path },
    // Sem `images`: vale a imagem gerada em opengraph-image.tsx desta pasta.
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: SITE_NAME,
      url: path,
      title: `${title} | ${SITE_NAME}`,
      description,
    },
  };
}

/** Frase curta com os números do dia, para o Google e para o compartilhamento. */
function descricaoDoFundo(fundo: {
  ticker: string;
  nome?: string | null;
  segmento?: string | null;
  cotacao?: number | string | null;
  ultimo_dividendo?: number | string | null;
  dy_12m?: number | string | null;
  pvp?: number | string | null;
}): string {
  const partes: string[] = [];
  if (fundo.cotacao != null) partes.push(`cotação R$ ${formatDecimal(fundo.cotacao)}`);
  if (fundo.ultimo_dividendo != null) partes.push(`último dividendo R$ ${formatDividend(fundo.ultimo_dividendo)}`);
  if (fundo.dy_12m != null) partes.push(`DY 12 meses ${formatPercent(fundo.dy_12m)}`);
  if (fundo.pvp != null) partes.push(`P/VP ${formatDecimal(fundo.pvp)}`);

  const nome = fundo.nome ? ` (${fundo.nome})` : "";
  const segmento = fundo.segmento ? ` Segmento: ${fundo.segmento}.` : "";
  const numeros = partes.length ? `: ${partes.join(", ")}.` : ".";

  return `${fundo.ticker}${nome}${numeros}${segmento} Histórico de dividendos, cotação e indicadores do fundo imobiliário.`;
}

export default async function FundoPage({ params }: Props) {
  const { ticker } = await params;

  const fundo = await carregarFundo(ticker);

  if (!fundo) {
    notFound();
  }

  // Todos os dividendos (não só os 10 últimos): resumo, DY e retorno total filtram por data.
  const [dividendos, cotacoes] = await Promise.all([
    getDividendosByFundo(fundo.id),
    getCotacoesByFundo(fundo.id),
  ]);

  // Uma única "data de hoje" (Brasília) para todos os cálculos da página.
  const hoje = hojeBrasilia();

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <RegistrarAcesso ticker={fundo.ticker} />

      <FundHeader fundoId={fundo.id} ticker={fundo.ticker} nome={fundo.nome} segmento={fundo.segmento} />

      <FundDataAlert alertas={alertasDoFundo(fundo)} />

      <FundSummary fundo={fundo} dividendos={dividendos} hoje={hoje} />

      <FundOverview
        cotacao={fundo.cotacao}
        dividendo={fundo.ultimo_dividendo}
        dy={fundo.dy_mensal}
        dy12m={fundo.dy_12m}
        dividendos={dividendos}
        cotacoes={cotacoes}
        hoje={hoje}
      />

      <FundIndicators fundo={fundo} />

      <FundDividendSection dividendos={dividendos} hoje={hoje} />

      <FundMarketSection cotacoes={cotacoes} hoje={hoje} />

      <FundInformation
        gestor={fundo.gestor}
        descricao={fundo.descricao}
        patrimonio={fundo.patrimonio}
        numero_cotistas={fundo.numero_cotistas}
        tipo_fundo={fundo.tipo_fundo}
        tipo_gestao={fundo.tipo_gestao}
        administrador={fundo.administrador}
      />

      <FundActions fundoId={fundo.id} ticker={fundo.ticker} />
    </div>
  );
}
