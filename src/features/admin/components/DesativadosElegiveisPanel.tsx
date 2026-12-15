"use client";

import { useState, useTransition } from "react";

import { alterarAtivoFundo, consultarDesativadosElegiveis } from "@/app/admin/components/actions";
import { MIN_COTISTAS_PADRAO, type FundoElegivel } from "@/lib/desativados-elegiveis";

function inteiro(n: number | null) {
  return n === null ? "--" : n.toLocaleString("pt-BR");
}

/**
 * Prévia dos fundos desativados que já passaram do limite de cotistas, pela lista atual da UseBolsaAI.
 * A consulta só roda ao clicar (uma chamada à API). Ativar usa a mesma ação do painel de fundos.
 */
export function DesativadosElegiveisPanel() {
  const [minimo, setMinimo] = useState(String(MIN_COTISTAS_PADRAO));
  const [elegiveis, setElegiveis] = useState<FundoElegivel[] | null>(null);
  const [resumo, setResumo] = useState<{ ausentes: string[]; abaixo: number; em: string; min: number } | null>(null);
  const [ativados, setAtivados] = useState<Set<string>>(new Set());
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, setPendente] = useState<string | null>(null);
  const [consultando, startConsulta] = useTransition();
  const [, startAtivacao] = useTransition();

  function consultar() {
    setErro(null);
    startConsulta(async () => {
      const r = await consultarDesativadosElegiveis(Number(minimo.replace(/\D/g, "")) || MIN_COTISTAS_PADRAO);
      if (!r.sucesso) {
        setErro(r.erro);
        return;
      }
      setElegiveis(r.elegiveis);
      setResumo({ ausentes: r.ausentesNaApi, abaixo: r.abaixoDoLimite, em: r.consultadoEm, min: r.minCotistas });
      setAtivados(new Set());
    });
  }

  function ativar(fundo: FundoElegivel) {
    setErro(null);
    setPendente(fundo.id);
    startAtivacao(async () => {
      const r = await alterarAtivoFundo(fundo.id, true);
      if (r.sucesso) setAtivados((s) => new Set(s).add(fundo.id));
      else setErro(r.erro ?? "Não foi possível ativar o fundo");
      setPendente(null);
    });
  }

  return (
    <div className="mt-6 rounded-xl border p-6">
      <h3 className="text-lg font-bold">Desativados que já passaram do limite</h3>
      <p className="mt-1 text-sm text-gray-600">
        Consulta a lista atual da UseBolsaAI (uma chamada) e mostra os fundos desativados que já
        têm cotistas suficientes. Nada é gravado até você clicar em Ativar.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-gray-500">Mínimo de cotistas</span>
          <input
            type="text"
            inputMode="numeric"
            value={minimo}
            onChange={(e) => setMinimo(e.target.value)}
            className="w-32 rounded-lg border px-3 py-2"
          />
        </label>
        <button
          type="button"
          onClick={consultar}
          disabled={consultando}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {consultando ? "Consultando..." : "Consultar UseBolsaAI"}
        </button>
      </div>

      {erro && <p className="mt-3 text-sm text-red-600">{erro}</p>}

      {elegiveis && resumo && (
        <>
          <p className="mt-4 text-sm text-gray-500">
            {elegiveis.length} {elegiveis.length === 1 ? "fundo passou" : "fundos passaram"} de{" "}
            {resumo.min.toLocaleString("pt-BR")} cotistas · {resumo.abaixo} ainda abaixo ou sem informação
            {resumo.ausentes.length > 0 && ` · ${resumo.ausentes.length} não aparecem na API`} · consultado às{" "}
            {new Date(resumo.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
          </p>

          {elegiveis.length > 0 && (
            <div className="mt-3 max-h-96 overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b text-gray-500">
                    <th className="p-2">Ticker</th>
                    <th className="p-2">Nome</th>
                    <th className="p-2 text-right">Cotistas no cadastro</th>
                    <th className="p-2 text-right">Cotistas hoje</th>
                    <th className="p-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {elegiveis.map((f) => {
                    const ativado = ativados.has(f.id);
                    return (
                      <tr key={f.id} className="border-b">
                        <td className="p-2 font-semibold">{f.ticker}</td>
                        <td className="p-2">{f.nome ?? "--"}</td>
                        <td className="p-2 text-right text-gray-500">{inteiro(f.cotistasCadastro)}</td>
                        <td className="p-2 text-right font-semibold">{inteiro(f.cotistasApi)}</td>
                        <td className="p-2 text-right">
                          {ativado ? (
                            <span className="text-xs font-semibold text-green-600">Ativado</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => ativar(f)}
                              disabled={pendente === f.id}
                              className="rounded-lg border px-3 py-1 text-xs font-semibold hover:bg-gray-50 disabled:opacity-50"
                            >
                              {pendente === f.id ? "Salvando..." : "Ativar"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {resumo.ausentes.length > 0 && (
            <p className="mt-3 text-xs text-gray-500">
              Não aparecem na API: {resumo.ausentes.join(", ")}
            </p>
          )}

          {ativados.size > 0 && (
            <p className="mt-3 text-sm text-gray-600">
              Os fundos ativados ganham cotação, dividendos e indicadores na próxima rotina da manhã.
            </p>
          )}
        </>
      )}
    </div>
  );
}
