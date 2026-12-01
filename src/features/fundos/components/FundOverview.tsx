import { FundMetrics } from "./FundMetrics";
import { FundYield } from "./FundYield";
import { FundTotalReturn } from "./FundTotalReturn";
import { Dividendo } from "@/features/dividendos/types/dividendo";
import { Cotacao } from "@/features/cotacoes/types/cotacao";

interface Props {
  cotacao: number;
  dividendo: number;
  dy: number;
  dy12m?: number | null;
  dividendos: Dividendo[];
  cotacoes: Cotacao[];
  hoje: string;
}

export function FundOverview({ cotacao, dividendo, dy, dy12m, dividendos, cotacoes, hoje }: Props) {
  return (
    <section className="mt-10">
      <h2 className="mb-5 text-2xl font-bold">Visão geral</h2>

      <div className="space-y-6">
        <FundMetrics cotacao={cotacao} dividendo={dividendo} dy={dy} />

        <FundYield cotacao={cotacao} dividendos={dividendos} dy12m={dy12m} hoje={hoje} />

        <FundTotalReturn dividendos={dividendos} cotacoes={cotacoes} hoje={hoje} />
      </div>
    </section>
  );
}
