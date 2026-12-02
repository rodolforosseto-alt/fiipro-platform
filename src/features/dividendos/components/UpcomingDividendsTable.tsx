"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDateBR, formatDividend } from "@/lib/format";
import { UpcomingDividendo } from "../types/upcoming-dividendo";

/** Quantidade exibida antes de clicar em "Ver todos". */
const QTD_INICIAL = 8;

interface Props {
  dividendos: UpcomingDividendo[];
}

export function UpcomingDividendsTable({ dividendos }: Props) {
  const [expandido, setExpandido] = useState(false);

  const visiveis = expandido ? dividendos : dividendos.slice(0, QTD_INICIAL);
  const temMais = dividendos.length > QTD_INICIAL;

  return (
    <>
      <div className="mt-8 overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left">
            <tr>
              <th className="p-3 text-right">#</th>
              <th className="p-3">Fundo</th>
              <th className="hidden p-3 text-right sm:table-cell">Data-com</th>
              <th className="p-3 text-right">Pagamento</th>
              <th className="p-3 text-right">Valor por cota</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((item, i) => (
              <tr key={item.id} className="border-t border-line">
                <td className="p-3 text-right text-muted">{i + 1}</td>
                <td className="p-3">
                  <Link href={`/fundos/${item.fundos?.ticker}`} className="font-bold text-ink hover:text-brand">
                    {item.fundos?.ticker}
                  </Link>
                  <span className="block text-muted">{item.fundos?.nome}</span>
                </td>
                <td className="hidden p-3 text-right text-muted sm:table-cell">{formatDateBR(item.data_corte)}</td>
                <td className="p-3 text-right text-ink">
                  {item.data_pagamento.startsWith("9999") ? "A definir" : formatDateBR(item.data_pagamento)}
                </td>
                <td className="p-3 text-right font-bold text-brand">R$ {formatDividend(item.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {temMais && (
        <button
          type="button"
          onClick={() => setExpandido((v) => !v)}
          aria-expanded={expandido}
          className="mt-4 block w-full rounded-lg border border-line py-2.5 text-center font-medium text-ink hover:border-brand hover:text-brand"
        >
          {expandido ? "Mostrar menos" : `Ver todos os ${dividendos.length} próximos dividendos`}
        </button>
      )}
    </>
  );
}
