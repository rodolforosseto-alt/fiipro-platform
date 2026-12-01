import { DividendSummary } from "@/features/dividendos/components/DividendSummary";
import { DividendChart } from "@/features/dividendos/components/DividendChart";
import { DividendHistory } from "@/features/dividendos/components/DividendHistory";
import { Dividendo } from "@/features/dividendos/types/dividendo";

/** Quantos pagamentos a tabela "Últimos dividendos" mostra. */
const LINHAS_HISTORICO = 10;

interface Props {
  /** Todos os dividendos do fundo, do mais recente para o mais antigo. */
  dividendos: Dividendo[];
  hoje: string;
}

export function FundDividendSection({ dividendos, hoje }: Props) {
  return (
    <section className="mt-10">
      <h2 className="mb-5 text-2xl font-bold">Dividendos</h2>

      <DividendSummary dividendos={dividendos} hoje={hoje} />

      <DividendChart dividendos={dividendos} />

      <DividendHistory dividendos={dividendos.slice(0, LINHAS_HISTORICO)} />
    </section>
  );
}
