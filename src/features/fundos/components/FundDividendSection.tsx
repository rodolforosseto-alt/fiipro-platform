import { DividendSummary } from "@/features/dividendos/components/DividendSummary";
import { DividendChart } from "@/features/dividendos/components/DividendChart";
import { DividendHistory } from "@/features/dividendos/components/DividendHistory";
import { Dividendo } from "@/features/dividendos/types/dividendo";
import { umAnoAntes } from "@/lib/fund-calcs";

/** Fundo sem pagamentos nos últimos 12 meses: a tabela mostra os mais recentes, até este limite. */
const LINHAS_SEM_JANELA = 10;

interface Props {
  /** Todos os dividendos do fundo, do mais recente para o mais antigo. */
  dividendos: Dividendo[];
  hoje: string;
}

export function FundDividendSection({ dividendos, hoje }: Props) {
  // A tabela mostra todos os pagamentos dos últimos 12 meses (e os já anunciados), não um número fixo de linhas.
  const corte = umAnoAntes(hoje);
  const ultimos12Meses = dividendos.filter((d) => d.data_pagamento.slice(0, 10) > corte);
  const linhas = ultimos12Meses.length > 0 ? ultimos12Meses : dividendos.slice(0, LINHAS_SEM_JANELA);

  return (
    <section className="mt-10">
      <h2 className="mb-5 text-2xl font-bold">Dividendos</h2>

      <DividendSummary dividendos={dividendos} hoje={hoje} />

      <DividendChart dividendos={dividendos} />

      <DividendHistory dividendos={linhas} />
    </section>
  );
}
