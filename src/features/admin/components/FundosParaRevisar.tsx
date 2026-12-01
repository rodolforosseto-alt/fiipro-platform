import Link from "next/link";
import { formatDecimal, formatPercent } from "@/lib/format";
import { alertasDoFundo } from "@/lib/fund-calcs";

interface FundoRevisao {
  ticker: string;
  nome: string;
  ativo: boolean | null;
  dy_12m: number | null;
  pvp: number | null;
  numero_cotistas: number | null;
}

interface Props {
  fundos: FundoRevisao[];
}

// Lista os fundos ativos que caem nas regras de alertasDoFundo (src/lib/fund-calcs.ts),
// dos mais populares para os menos, que são os que mais aparecem para o público.
export function FundosParaRevisar({ fundos }: Props) {
  const lista = fundos
    .filter((f) => f.ativo !== false)
    .map((f) => ({ ...f, alertas: alertasDoFundo(f) }))
    .filter((f) => f.alertas.length > 0)
    .sort((a, b) => (b.numero_cotistas ?? 0) - (a.numero_cotistas ?? 0));

  if (lista.length === 0) {
    return <p className="rounded-xl border p-5 text-gray-500">Nenhum fundo ativo com indicadores fora do comum.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border">
      <p className="p-4 text-sm text-gray-500">{lista.length} fundos para conferir.</p>
      <table className="w-full text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-3 text-left">Fundo</th>
            <th className="p-3 text-right">DY 12m</th>
            <th className="p-3 text-right">P/VP</th>
            <th className="p-3 text-right">Cotistas</th>
            <th className="p-3 text-left">Motivo</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((f) => (
            <tr key={f.ticker} className="border-t">
              <td className="p-3">
                <Link href={`/fundos/${f.ticker}`} className="font-bold hover:underline">
                  {f.ticker}
                </Link>
                <span className="block text-gray-500">{f.nome}</span>
              </td>
              <td className="p-3 text-right">{formatPercent(f.dy_12m)}</td>
              <td className="p-3 text-right">{formatDecimal(f.pvp)}</td>
              <td className="p-3 text-right">{(f.numero_cotistas ?? 0).toLocaleString("pt-BR")}</td>
              <td className="p-3">{f.alertas.join("; ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
