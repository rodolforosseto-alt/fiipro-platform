import { formatDividend } from "@/lib/format";
import { resumoDividendos } from "@/lib/fund-calcs";
import { Dividendo } from "../types/dividendo";

interface Props {
  dividendos: Dividendo[];
  /** Hoje em Brasília (AAAA-MM-DD), calculado uma vez na página. */
  hoje: string;
}

// Usa todos os dividendos do fundo, filtrados por data (últimos 12 meses, só pagos),
// com a mesma regra do DY 12 meses da rota de indicadores.
export function DividendSummary({ dividendos, hoje }: Props) {
  const resumo = resumoDividendos(dividendos, hoje);

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold">Resumo de dividendos</h2>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border p-5">
          <p className="text-gray-500">Último dividendo pago</p>
          <p className="mt-2 text-2xl font-bold">
            {resumo.ultimo ? `R$ ${formatDividend(resumo.ultimo.valor)}` : "--"}
          </p>
        </div>

        <div className="rounded-xl border p-5">
          <p className="text-gray-500">Média por pagamento (12 meses)</p>
          <p className="mt-2 text-2xl font-bold">
            {resumo.pagamentos12m > 0 ? `R$ ${formatDividend(resumo.media12m)}` : "--"}
          </p>
        </div>

        <div className="rounded-xl border p-5">
          <p className="text-gray-500">Pagamentos nos últimos 12 meses</p>
          <p className="mt-2 text-2xl font-bold">{resumo.pagamentos12m}</p>
        </div>
      </div>
    </section>
  );
}
