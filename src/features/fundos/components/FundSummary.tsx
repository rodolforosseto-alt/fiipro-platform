import Link from "next/link";

import { Dividendo } from "@/features/dividendos/types/dividendo";
import { Fundo } from "../types/fundo";
import { resumoDividendos } from "@/lib/fund-calcs";
import { frasesDoResumo } from "@/lib/resumo-fundo";
import { formatDateBR } from "@/lib/format";

interface Props {
  fundo: Fundo;
  dividendos: Dividendo[];
  hoje: string;
}

/** "Em resumo": o fundo explicado em poucas frases, antes dos números. */
export function FundSummary({ fundo, dividendos, hoje }: Props) {
  const frases = frasesDoResumo(fundo, resumoDividendos(dividendos, hoje));

  return (
    <section className="mt-8 rounded-2xl border border-line bg-surface p-6">
      <h2 className="font-display text-3xl uppercase tracking-wide text-ink">Em resumo</h2>

      <p className="mt-3 text-lg leading-relaxed text-ink">{frases.join(" ")}</p>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <Link href={`/calculadora?fundo=${fundo.ticker}`} className="font-medium text-brand hover:underline">
          Simular a bola de neve com {fundo.ticker} →
        </Link>
        {fundo.indicadores_referencia && (
          <span className="text-muted">Dados do informe de {formatDateBR(fundo.indicadores_referencia)} e cotação do último pregão.</span>
        )}
      </div>
    </section>
  );
}
