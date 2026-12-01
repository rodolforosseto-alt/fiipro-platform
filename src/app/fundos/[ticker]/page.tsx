import { notFound } from "next/navigation";

import { getFundoByTicker } from "@/features/fundos/services/fundos.service";
import { getDividendosByFundo } from "@/features/dividendos/services/dividendos.service";
import { getCotacoesByFundo } from "@/features/cotacoes/services/cotacoes.service";
import { registrarAcessoFundo } from "@/features/analytics/services/access.service";

import { FundHeader } from "@/features/fundos/components/FundHeader";
import { FundActions } from "@/features/fundos/components/FundActions";
import { FundInformation } from "@/features/fundos/components/FundInformation";
import { FundOverview } from "@/features/fundos/components/FundOverview";
import { FundIndicators } from "@/features/fundos/components/FundIndicators";
import { FundDividendSection } from "@/features/fundos/components/FundDividendSection";
import { FundMarketSection } from "@/features/fundos/components/FundMarketSection";
import { FundDataAlert } from "@/features/fundos/components/FundDataAlert";

import { alertasDoFundo, hojeBrasilia } from "@/lib/fund-calcs";

interface Props {
  params: Promise<{
    ticker: string;
  }>;
}

export default async function FundoPage({ params }: Props) {
  const { ticker } = await params;

  const fundo = await getFundoByTicker(ticker);

  if (!fundo) {
    notFound();
  }

  // Todos os dividendos (não só os 10 últimos): resumo, DY e retorno total filtram por data.
  const [, dividendos, cotacoes] = await Promise.all([
    registrarAcessoFundo(fundo.id, fundo.ticker),
    getDividendosByFundo(fundo.id),
    getCotacoesByFundo(fundo.id),
  ]);

  // Uma única "data de hoje" (Brasília) para todos os cálculos da página.
  const hoje = hojeBrasilia();

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <FundHeader ticker={fundo.ticker} nome={fundo.nome} segmento={fundo.segmento} />

      <FundDataAlert alertas={alertasDoFundo(fundo)} />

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

      <FundActions ticker={fundo.ticker} />
    </div>
  );
}
