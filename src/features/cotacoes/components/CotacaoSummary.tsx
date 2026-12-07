import { formatDecimal, formatPercent } from "@/lib/format";
import { resumoCotacoes } from "@/lib/fund-calcs";
import { Cotacao } from "../types/cotacao";
import { MetricCard } from "@/components/finance/MetricCard";

interface Props {
  cotacoes: Cotacao[];
  hoje: string;
}

export function CotacaoSummary({ cotacoes, hoje }: Props) {
  const resumo = resumoCotacoes(cotacoes, hoje);
  if (!resumo) return null;

  return (
    <section className="mt-10">
      <h2 className="mb-5 text-2xl font-bold">Resumo de cotação</h2>

      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard title="Cotação atual" value={`R$ ${formatDecimal(resumo.atual)}`} />
        <MetricCard title="Maior 12 meses" value={`R$ ${formatDecimal(resumo.maior)}`} />
        <MetricCard title="Menor 12 meses" value={`R$ ${formatDecimal(resumo.menor)}`} />
        <MetricCard
          title="Variação em 12 meses"
          info="variacao_cota"
          value={formatPercent(resumo.variacao)}
          description={resumo.variacao == null ? "Histórico curto ou mudança de patamar no período." : undefined}
        />
      </div>
    </section>
  );
}
