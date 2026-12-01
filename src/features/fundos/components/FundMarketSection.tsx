import { CotacaoSummary } from "@/features/cotacoes/components/CotacaoSummary";
import { CotacaoChart } from "@/features/cotacoes/components/CotacaoChart";
import { Cotacao } from "@/features/cotacoes/types/cotacao";
import { cotacoes12m } from "@/lib/fund-calcs";

interface Props {
  cotacoes: Cotacao[];
  hoje: string;
}

export function FundMarketSection({ cotacoes, hoje }: Props) {
  return (
    <section className="mt-10">
      <h2 className="mb-5 text-2xl font-bold">Mercado</h2>

      <CotacaoSummary cotacoes={cotacoes} hoje={hoje} />

      {/* O gráfico recebe só os 12 meses, já sem cotações isoladas fora da curva. */}
      <CotacaoChart cotacoes={cotacoes12m(cotacoes, hoje)} />
    </section>
  );
}
