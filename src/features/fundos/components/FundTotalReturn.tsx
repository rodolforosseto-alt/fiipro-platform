import { formatPercent } from "@/lib/format";
import { MotivoSemRetorno, retornoTotal12m } from "@/lib/fund-calcs";
import { Dividendo } from "@/features/dividendos/types/dividendo";
import { Cotacao } from "@/features/cotacoes/types/cotacao";
import { MetricCard } from "@/components/finance/MetricCard";

interface Props {
  dividendos: Dividendo[];
  cotacoes: Cotacao[];
  hoje: string;
}

const MOTIVOS: Record<MotivoSemRetorno, string> = {
  SEM_COTACOES: "Ainda não há cotações suficientes para calcular.",
  HISTORICO_CURTO: "O histórico de cotações ainda não cobre 12 meses.",
  QUEBRA_DE_PATAMAR:
    "A cotação mudou de patamar no período (possível grupamento ou desdobramento). Cálculo em revisão.",
};

export function FundTotalReturn({ dividendos, cotacoes, hoje }: Props) {
  const r = retornoTotal12m(dividendos, cotacoes, hoje);

  return (
    <section className="mt-10">
      <MetricCard
        title="Retorno total últimos 12 meses"
        info="retorno_total"
        value={r.ok ? formatPercent(r.retorno) : "--"}
        description={
          r.ok
            ? `Dividendos recebidos + variação da cotação (${formatPercent(r.variacaoCotacao)}), sem reinvestir.`
            : MOTIVOS[r.motivo]
        }
      />
    </section>
  );
}
