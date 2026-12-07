"use client";

import { useEffect, useMemo, useState } from "react";

import { FundList } from "./FundList";
import { FundTable } from "./FundTable";
import { Fundo } from "../types/fundo";
import {
  OPCOES_ORDEM,
  filtrarFundos,
  ordenarFundos,
  segmentosDaLista,
  type ChaveOrdem,
  type Direcao,
} from "@/lib/lista-fundos";

interface Props {
  initialFundos: Fundo[];
}

type Visao = "cards" | "tabela";

const POR_PAGINA = 60;
const CHAVE_VISAO = "fiipro:lista-visao";

export function FundosPageClient({ initialFundos }: Props) {
  const [termo, setTermo] = useState("");
  const [segmento, setSegmento] = useState<string | null>(null);
  const [ordem, setOrdem] = useState<ChaveOrdem>("numero_cotistas");
  const [direcao, setDirecao] = useState<Direcao>("desc");
  const [visao, setVisao] = useState<Visao>("cards");
  const [limite, setLimite] = useState(POR_PAGINA);

  // Lembra a visão escolhida neste navegador (melhor esforço).
  useEffect(() => {
    try {
      const salva = window.localStorage.getItem(CHAVE_VISAO);
      if (salva === "cards" || salva === "tabela") setVisao(salva);
    } catch {
      /* armazenamento indisponível */
    }
  }, []);

  function trocarVisao(v: Visao) {
    setVisao(v);
    try {
      window.localStorage.setItem(CHAVE_VISAO, v);
    } catch {
      /* armazenamento indisponível */
    }
  }

  const segmentos = useMemo(() => segmentosDaLista(initialFundos), [initialFundos]);

  const resultado = useMemo(
    () => ordenarFundos(filtrarFundos(initialFundos, termo, segmento), ordem, direcao),
    [initialFundos, termo, segmento, ordem, direcao],
  );

  const visiveis = resultado.slice(0, limite);

  // Busca, filtro e ordem novos voltam para a primeira "página".
  function mudarTermo(t: string) {
    setTermo(t);
    setLimite(POR_PAGINA);
  }

  function mudarSegmento(s: string | null) {
    setSegmento(s);
    setLimite(POR_PAGINA);
  }

  function escolherOrdem(chave: ChaveOrdem) {
    const opcao = OPCOES_ORDEM.find((o) => o.chave === chave);
    setOrdem(chave);
    setDirecao(opcao?.direcaoPadrao ?? "desc");
    setLimite(POR_PAGINA);
  }

  /** Clique no cabeçalho da tabela: mesma coluna inverte o sentido. */
  function ordenarPelaColuna(chave: ChaveOrdem) {
    if (chave === ordem) {
      setDirecao((d) => (d === "asc" ? "desc" : "asc"));
      setLimite(POR_PAGINA);
    } else {
      escolherOrdem(chave);
    }
  }

  const opcaoAtual = OPCOES_ORDEM.find((o) => o.chave === ordem && o.direcaoPadrao === direcao);

  return (
    <>
      <input
        type="search"
        value={termo}
        onChange={(e) => mudarTermo(e.target.value)}
        placeholder="Digite o ticker ou nome do fundo"
        aria-label="Buscar fundo por ticker ou nome"
        className="w-full rounded-lg border p-3"
      />

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => mudarSegmento(null)}
          className={`rounded-lg border px-4 py-2 text-sm ${segmento === null ? "bg-brand text-white" : "bg-white"}`}
        >
          Todos ({initialFundos.length})
        </button>
        {segmentos.map((s) => (
          <button
            type="button"
            key={s.segmento}
            onClick={() => mudarSegmento(s.segmento)}
            className={`rounded-lg border px-4 py-2 text-sm ${segmento === s.segmento ? "bg-brand text-white" : "bg-white"}`}
          >
            {s.segmento} ({s.total})
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-gray-500">{resultado.length} fundos encontrados</p>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-muted">
            Ordenar por
            <select
              value={opcaoAtual ? opcaoAtual.chave : ""}
              onChange={(e) => escolherOrdem(e.target.value as ChaveOrdem)}
              className="rounded-lg border bg-white px-3 py-2 text-ink"
            >
              {!opcaoAtual && <option value="">Personalizada (tabela)</option>}
              {OPCOES_ORDEM.map((o) => (
                <option key={o.chave} value={o.chave}>
                  {o.rotulo}
                </option>
              ))}
            </select>
          </label>

          <div className="flex overflow-hidden rounded-lg border text-sm" role="group" aria-label="Forma de exibição">
            {(["cards", "tabela"] as Visao[]).map((v) => (
              <button
                type="button"
                key={v}
                onClick={() => trocarVisao(v)}
                aria-pressed={visao === v}
                className={`px-4 py-2 ${visao === v ? "bg-brand text-white" : "bg-white"}`}
              >
                {v === "cards" ? "Cartões" : "Tabela"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {resultado.length === 0 ? (
        <div className="mt-10 rounded-xl border p-8 text-center">
          <h3 className="text-xl font-bold">Nenhum fundo encontrado</h3>
          <p className="mt-2 text-gray-500">Tente outro ticker, nome ou segmento.</p>
        </div>
      ) : (
        <div className="mt-6">
          {visao === "cards" ? (
            <FundList fundos={visiveis} />
          ) : (
            <FundTable fundos={visiveis} ordem={ordem} direcao={direcao} onOrdenar={ordenarPelaColuna} />
          )}

          {resultado.length > limite && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setLimite((l) => l + POR_PAGINA)}
                className="rounded-lg border border-brand px-6 py-3 font-medium text-brand hover:bg-surface"
              >
                Mostrar mais {Math.min(POR_PAGINA, resultado.length - limite)} de {resultado.length - limite} restantes
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
