import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { formatRankingValue } from "@/lib/format";
import { DefinicaoRanking, RANKINGS, topHome } from "@/lib/rankings";
import { Fundo } from "@/features/fundos/types/fundo";

interface Props {
  fundos: Fundo[];
}

function RankCard({ def, fundos }: { def: DefinicaoRanking; fundos: Fundo[] }) {
  const linhas = topHome(fundos, def);

  return (
    <Card className="flex flex-col">
      <h3 className="text-lg font-bold text-ink">{def.titulo}</h3>

      <p className="mt-1 text-sm text-muted">{def.dica}</p>

      <div className="mt-4 flex-1">
        {linhas.length === 0 ? (
          <p className="border-t border-line py-4 text-sm text-muted">Sem dados suficientes ainda.</p>
        ) : (
          linhas.map((linha) => (
            <Link
              key={linha.fundo.ticker}
              href={`/fundos/${linha.fundo.ticker}`}
              className="flex items-center justify-between gap-3 border-t border-line py-3 hover:bg-surface"
            >
              <span className="min-w-0">
                <span className="block font-bold text-ink">
                  <span className="mr-2 text-sm font-normal text-muted">{linha.posicao}</span>
                  {linha.fundo.ticker}
                </span>
                <span className="block truncate text-sm text-muted">{linha.fundo.nome}</span>
              </span>

              <span className="shrink-0 text-lg font-bold text-brand">{formatRankingValue(linha.valor, def.formato)}</span>
            </Link>
          ))
        )}
      </div>

      <Link
        href={`/rankings?por=${def.id}`}
        className="mt-4 block rounded-lg border border-line py-2.5 text-center font-medium text-ink hover:border-brand hover:text-brand"
      >
        Ver ranking completo
      </Link>
    </Card>
  );
}

export function Rankings({ fundos }: Props) {
  return (
    <section id="rankings" className="pt-16">
      <Container>
        <h2 className="font-display text-5xl uppercase leading-none tracking-wide text-ink">Rankings do dia</h2>

        <p className="mt-3 max-w-2xl text-muted">
          Pontos de partida para estudar, não recomendação de investimento. Os rankings de DY e P/VP consideram
          apenas fundos com mais de 10 mil cotistas e deixam de fora indicadores fora do comum (DY acima de 25% ou
          P/VP abaixo de 0,30). No ranking completo aparecem todos.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {RANKINGS.map((def) => (
            <RankCard key={def.id} def={def} fundos={fundos} />
          ))}
        </div>
      </Container>
    </section>
  );
}
