import { Dividendo } from "@/features/dividendos/types/dividendo";
import { MetricCard } from "@/components/finance/MetricCard";
import { formatPercent } from "@/lib/format";
import { resumoDividendos } from "@/lib/fund-calcs";

interface Props {
  cotacao: number;
  dividendos: Dividendo[];
  dy12m?: number | null;
  hoje: string;
}

export function FundYield({ cotacao, dividendos, dy12m, hoje }: Props) {
  // O valor oficial é o dy_12m da rota de indicadores; o cálculo local é só reserva
  // para fundos que ainda não passaram por ela. As duas contas usam a mesma regra.
  const resumo = resumoDividendos(dividendos, hoje);
  const dyLocal = cotacao > 0 ? (resumo.total12m / cotacao) * 100 : null;

  return (
    <section className="mt-10">
      <MetricCard
        title="Dividend Yield últimos 12 meses"
        value={formatPercent(dy12m ?? dyLocal)}
        info="dy_12m"
        description={`Soma dos dividendos pagos nos últimos 12 meses (${resumo.pagamentos12m} pagamentos) dividida pela cotação.`}
      />
    </section>
  );
}
