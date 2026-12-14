"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { buscarParaCalculadora } from "@/lib/lista-fundos";

export interface FundoSelecionavel {
  id: string;
  ticker: string;
  nome: string | null;
  segmento: string | null;
  numero_cotistas: number | string | null;
}

interface Props {
  fundos: FundoSelecionavel[];
  /** Parâmetros extras mantidos no link do fundo (ex.: "&modo=renda&renda=1000"). */
  sufixoLink?: string;
}

const POR_PAGINA = 24;

/** Busca por ticker ou nome; sem busca, mostra primeiro os fundos com mais cotistas. */
export function FundSelectorClient({ fundos, sufixoLink = "" }: Props) {
  const [termo, setTermo] = useState("");
  const [limite, setLimite] = useState(POR_PAGINA);

  const resultado = useMemo(() => buscarParaCalculadora(fundos, termo), [fundos, termo]);
  const visiveis = resultado.slice(0, limite);

  function mudarTermo(t: string) {
    setTermo(t);
    setLimite(POR_PAGINA);
  }

  return (
    <>
      <input
        type="search"
        value={termo}
        onChange={(e) => mudarTermo(e.target.value)}
        placeholder="Digite o ticker ou nome do fundo (ex.: MXRF11)"
        aria-label="Buscar fundo por ticker ou nome"
        className="mt-6 w-full rounded-lg border p-3"
      />

      <p className="mt-3 text-sm text-gray-500">
        {termo.trim()
          ? `${resultado.length} ${resultado.length === 1 ? "fundo encontrado" : "fundos encontrados"}`
          : `${fundos.length} fundos · os com mais cotistas aparecem primeiro`}
      </p>

      {resultado.length === 0 ? (
        <p className="mt-6 text-gray-600">
          Nenhum fundo encontrado. Confira o ticker ou tente parte do nome.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {visiveis.map((fundo) => (
            <Link
              key={fundo.id}
              href={`/calculadora?fundo=${fundo.ticker}${sufixoLink}`}
              className="rounded-xl border p-5 transition hover:border-brand hover:shadow-md"
            >
              <h3 className="text-xl font-bold">{fundo.ticker}</h3>
              <p className="mt-1 text-sm text-gray-600">{fundo.nome}</p>
              <span className="mt-3 inline-block text-sm text-brand">Simular →</span>
            </Link>
          ))}
        </div>
      )}

      {resultado.length > limite && (
        <button
          type="button"
          onClick={() => setLimite((l) => l + POR_PAGINA)}
          className="mt-6 rounded-lg border px-6 py-3 font-semibold"
        >
          Mostrar mais ({resultado.length - limite} restantes)
        </button>
      )}
    </>
  );
}
