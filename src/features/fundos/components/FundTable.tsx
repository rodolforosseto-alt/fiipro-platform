import Link from "next/link";

import { Fundo } from "../types/fundo";
import { formatCompactMoney, formatDecimal, formatDividend, formatPercent } from "@/lib/format";
import type { ChaveOrdem, Direcao } from "@/lib/lista-fundos";

interface Props {
  fundos: Fundo[];
  ordem: ChaveOrdem;
  direcao: Direcao;
  onOrdenar: (chave: ChaveOrdem) => void;
}

const COLUNAS: { chave: ChaveOrdem | null; rotulo: string; alinhar?: "right" }[] = [
  { chave: "ticker", rotulo: "Fundo" },
  { chave: null, rotulo: "Segmento" },
  { chave: "cotacao", rotulo: "Cotação", alinhar: "right" },
  { chave: null, rotulo: "Últ. dividendo", alinhar: "right" },
  { chave: "dy_12m", rotulo: "DY 12m", alinhar: "right" },
  { chave: "pvp", rotulo: "P/VP", alinhar: "right" },
  { chave: "numero_cotistas", rotulo: "Cotistas", alinhar: "right" },
  { chave: "liquidez_media_diaria", rotulo: "Liquidez/dia", alinhar: "right" },
];

export function FundTable({ fundos, ordem, direcao, onOrdenar }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[820px] text-sm">
        <thead className="bg-surface text-left text-muted">
          <tr>
            {COLUNAS.map((c, i) => {
              const ativa = c.chave === ordem;
              return (
                <th
                  key={c.rotulo}
                  scope="col"
                  aria-sort={ativa ? (direcao === "asc" ? "ascending" : "descending") : undefined}
                  className={`px-4 py-3 font-medium ${c.alinhar === "right" ? "text-right" : ""} ${
                    i === 0 ? "sticky left-0 bg-surface" : ""
                  }`}
                >
                  {c.chave ? (
                    <button
                      type="button"
                      onClick={() => onOrdenar(c.chave!)}
                      className={`inline-flex items-center gap-1 hover:text-brand ${ativa ? "text-ink" : ""}`}
                    >
                      {c.rotulo}
                      <span aria-hidden="true" className="text-xs">
                        {ativa ? (direcao === "asc" ? "▲" : "▼") : "↕"}
                      </span>
                    </button>
                  ) : (
                    c.rotulo
                  )}
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {fundos.map((f) => (
            <tr key={f.id} className="border-t border-line hover:bg-surface/60">
              <td className="sticky left-0 bg-white px-4 py-3">
                <Link href={`/fundos/${f.ticker}`} className="font-bold text-ink hover:text-brand">
                  {f.ticker}
                </Link>
                <div className="max-w-[220px] truncate text-xs text-muted">{f.nome}</div>
              </td>
              <td className="px-4 py-3 text-muted">{f.segmento || "--"}</td>
              <td className="px-4 py-3 text-right">{f.cotacao != null ? `R$ ${formatDecimal(f.cotacao)}` : "--"}</td>
              <td className="px-4 py-3 text-right">
                {f.ultimo_dividendo != null ? `R$ ${formatDividend(f.ultimo_dividendo)}` : "--"}
              </td>
              <td className="px-4 py-3 text-right font-semibold text-brand">{formatPercent(f.dy_12m)}</td>
              <td className="px-4 py-3 text-right">{formatDecimal(f.pvp)}</td>
              <td className="px-4 py-3 text-right">
                {f.numero_cotistas != null ? Number(f.numero_cotistas).toLocaleString("pt-BR") : "--"}
              </td>
              <td className="px-4 py-3 text-right">{formatCompactMoney(f.liquidez_media_diaria, "--")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
