import { pageMetadata } from "@/lib/seo";
import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { getFundos } from "@/features/fundos/services/fundos.service";
import { Fundo } from "@/features/fundos/types/fundo";
import { formatRankingValue } from "@/lib/format";
import { RANKINGS, definicaoRanking, ordenarRanking } from "@/lib/rankings";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Rankings de fundos imobiliários",
  description:
    "Rankings completos de FIIs por dividend yield, P/VP, patrimônio e liquidez, com alerta para indicadores fora do comum.",
  path: "/rankings",
});

interface Props {
  searchParams: Promise<{ por?: string | string[] }>;
}

export default async function RankingsPage({ searchParams }: Props) {
  const { por } = await searchParams;
  const def = definicaoRanking(Array.isArray(por) ? por[0] : por);
  const fundos = (await getFundos()) as Fundo[];
  const linhas = ordenarRanking(fundos, def);

  return (
    <Container>
      <div className="py-10">
        <h1 className="font-display text-5xl uppercase leading-none tracking-wide text-ink">Rankings</h1>

        <p className="mt-3 max-w-3xl text-muted">
          Ranking completo dos {fundos.length} fundos acompanhados. Pontos de partida para estudar, não recomendação
          de investimento.
        </p>

        <nav aria-label="Escolher ranking" className="mt-6 flex flex-wrap gap-2">
          {RANKINGS.map((r) => (
            <Link
              key={r.id}
              href={`/rankings?por=${r.id}`}
              aria-current={r.id === def.id ? "page" : undefined}
              className={
                r.id === def.id
                  ? "rounded-full bg-ink px-4 py-2 text-sm font-bold text-white"
                  : "rounded-full border border-line px-4 py-2 text-sm font-medium text-ink hover:border-brand hover:text-brand"
              }
            >
              {r.titulo}
            </Link>
          ))}
        </nav>

        <div className="mt-6 rounded-xl border border-line bg-surface p-5">
          <h2 className="text-lg font-bold text-ink">{def.titulo}</h2>
          <p className="mt-1 text-sm text-muted">{def.explicacao}</p>
        </div>

        {linhas.length === 0 ? (
          <p className="mt-6 rounded-xl border border-line p-6 text-muted">
            Ainda não há dados suficientes para este ranking.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left">
                <tr>
                  <th className="p-3 text-right">#</th>
                  <th className="p-3">Fundo</th>
                  <th className="hidden p-3 md:table-cell">Segmento</th>
                  <th className="p-3 text-right">{def.coluna}</th>
                  <th className="hidden p-3 text-right sm:table-cell">Cotistas</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((linha) => (
                  <tr key={linha.fundo.ticker} className="border-t border-line">
                    <td className="p-3 text-right text-muted">{linha.posicao}</td>
                    <td className="p-3">
                      <Link href={`/fundos/${linha.fundo.ticker}`} className="font-bold text-ink hover:text-brand">
                        {linha.fundo.ticker}
                      </Link>
                      {linha.alertas.length > 0 && (
                        <span
                          title={`${linha.alertas.join(" e ")}. Confira os informes oficiais antes de tirar conclusões.`}
                          className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-900"
                        >
                          Fora do comum
                        </span>
                      )}
                      <span className="block text-muted">{linha.fundo.nome}</span>
                    </td>
                    <td className="hidden p-3 text-muted md:table-cell">{linha.fundo.segmento ?? "--"}</td>
                    <td className="p-3 text-right font-bold text-brand">{formatRankingValue(linha.valor, def.formato)}</td>
                    <td className="hidden p-3 text-right text-muted sm:table-cell">
                      {linha.fundo.numero_cotistas != null ? linha.fundo.numero_cotistas.toLocaleString("pt-BR") : "--"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 text-xs text-muted">
          &quot;Fora do comum&quot;: DY de 12 meses acima de 25% ou P/VP abaixo de 0,30. Pode ser evento ainda não
          ajustado nos dados (grupamento, desdobramento, amortização) ou risco real do fundo.
        </p>
      </div>
    </Container>
  );
}
