"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/features/auth/AuthProvider";
import { ContaNav } from "@/features/auth/ContaNav";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import { calcularCarteira, validarPosicao, type DividendoHistorico, type PosicaoEntrada } from "@/lib/carteira-calcs";
import { formatDateBR, formatDividend } from "@/lib/format";
import { hojeBrasilia } from "@/lib/fund-calcs";

interface FundoOpcao {
  id: string;
  ticker: string;
  nome: string | null;
}

interface Pagamento {
  ticker: string;
  data_corte: string | null;
  data_pagamento: string;
  valorPorCota: number;
  total: number;
}

const brl = (v: number | null | undefined) =>
  v == null || !Number.isFinite(v) ? "--" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (v: number | null | undefined, sinal = false) =>
  v == null || !Number.isFinite(v)
    ? "--"
    : `${sinal && v > 0 ? "+" : ""}${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const corResultado = (v: number | null | undefined) => (v == null ? "" : v > 0 ? "text-brand" : v < 0 ? "text-red-700" : "");
const decimalBR = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });

export function CarteiraClient() {
  const { user } = useAuth();
  const [opcoes, setOpcoes] = useState<FundoOpcao[]>([]);
  const [entradas, setEntradas] = useState<PosicaoEntrada[] | null>(null);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [historico, setHistorico] = useState<DividendoHistorico[]>([]);
  const [hoje] = useState(() => hojeBrasilia());
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [ticker, setTicker] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [preco, setPreco] = useState("");
  const [dataCompra, setDataCompra] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // ?adicionar=HGLG11 vindo da página do fundo
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("adicionar");
    if (t) setTicker(t.toUpperCase());
  }, []);

  const carregar = useCallback(async () => {
    const supabase = getSupabaseBrowser();
    const [fundosRes, carteiraRes] = await Promise.all([
      supabase.from("fundos").select("id, ticker, nome").eq("ativo", true).order("ticker"),
      supabase
        .from("carteira")
        .select("quantidade, preco_medio, data_compra, fundos (id, ticker, nome, segmento, cotacao, ultimo_dividendo, dy_12m)"),
    ]);

    if (fundosRes.data) setOpcoes(fundosRes.data as FundoOpcao[]);
    if (carteiraRes.error) {
      setErroCarga("Não foi possível carregar sua carteira agora.");
      setEntradas([]);
      return;
    }

    const lista: PosicaoEntrada[] = (carteiraRes.data ?? [])
      .map((r) => {
        const f = Array.isArray(r.fundos) ? r.fundos[0] : r.fundos;
        if (!f) return null;
        return {
          fundo_id: f.id,
          ticker: f.ticker,
          nome: f.nome,
          segmento: f.segmento,
          cotacao: f.cotacao,
          ultimo_dividendo: f.ultimo_dividendo,
          dy_12m: f.dy_12m,
          quantidade: r.quantidade,
          preco_medio: r.preco_medio,
          data_compra: r.data_compra,
        } as PosicaoEntrada;
      })
      .filter((p): p is PosicaoEntrada => p !== null);
    setEntradas(lista);

    if (lista.length === 0) {
      setPagamentos([]);
      setHistorico([]);
      return;
    }

    // Histórico de dividendos dos fundos da carteira, para o rendimento com dividendos.
    // Busca em páginas de 1000 (limite padrão do Supabase por consulta).
    const ids = lista.map((p) => p.fundo_id);
    const todos: DividendoHistorico[] = [];
    for (let inicio = 0; inicio < 20000; inicio += 1000) {
      const { data: pagina, error: erroHist } = await supabase
        .from("dividendos")
        .select("fundo_id, data_corte, data_pagamento, valor")
        .in("fundo_id", ids)
        .order("data_pagamento", { ascending: true })
        .range(inicio, inicio + 999);
      if (erroHist || !pagina) break;
      todos.push(...(pagina as DividendoHistorico[]));
      if (pagina.length < 1000) break;
    }
    setHistorico(todos);

    // Pagamentos já anunciados (a partir de hoje; 9999-12-31 = "a definir" fica fora).
    const { data: divs } = await supabase
      .from("dividendos")
      .select("fundo_id, data_corte, data_pagamento, valor")
      .in("fundo_id", lista.map((p) => p.fundo_id))
      .gte("data_pagamento", hojeBrasilia())
      .lt("data_pagamento", "9999-01-01")
      .order("data_pagamento", { ascending: true });

    const porId = new Map(lista.map((p) => [p.fundo_id, p]));
    setPagamentos(
      (divs ?? []).map((d) => {
        const p = porId.get(d.fundo_id)!;
        return {
          ticker: p.ticker,
          data_corte: d.data_corte,
          data_pagamento: d.data_pagamento,
          valorPorCota: Number(d.valor),
          total: Number(d.valor) * Number(p.quantidade),
        };
      }),
    );
  }, []);

  useEffect(() => {
    if (user) carregar();
  }, [user, carregar]);

  const resumo = useMemo(() => (entradas ? calcularCarteira(entradas, historico, hoje) : null), [entradas, historico, hoje]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErroForm(null);
    setAviso(null);

    const t = ticker.trim().toUpperCase();
    const fundo = opcoes.find((o) => o.ticker === t);
    if (!fundo) {
      setErroForm("Escolha um fundo da lista (digite o ticker, ex.: HGLG11).");
      return;
    }
    const v = validarPosicao(quantidade, preco, dataCompra, hoje);
    if (!v.ok) {
      setErroForm(v.erro);
      return;
    }

    setSalvando(true);
    const { error } = await getSupabaseBrowser()
      .from("carteira")
      .upsert(
        {
          user_id: user.id,
          fundo_id: fundo.id,
          quantidade: v.dados.quantidade,
          preco_medio: v.dados.precoMedio,
          data_compra: v.dados.dataCompra,
        },
        { onConflict: "user_id,fundo_id" },
      );
    setSalvando(false);

    if (error) {
      setErroForm(error.message.includes("Limite") ? "Limite de 200 fundos na carteira atingido." : "Não foi possível salvar. Tente de novo.");
      return;
    }

    const existia = entradas?.some((p) => p.fundo_id === fundo.id);
    setAviso(existia ? `${t} atualizado.` : `${t} adicionado à carteira.`);
    setTicker("");
    setQuantidade("");
    setPreco("");
    setDataCompra("");
    carregar();
  }

  function editar(fundoId: string) {
    const p = entradas?.find((x) => x.fundo_id === fundoId);
    if (!p) return;
    setTicker(p.ticker);
    setQuantidade(String(Number(p.quantidade)));
    setPreco(decimalBR(Number(p.preco_medio)));
    setDataCompra(p.data_compra ?? "");
    setAviso(null);
    setErroForm(null);
    document.getElementById("form-carteira")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function remover(fundoId: string, t: string) {
    const { error } = await getSupabaseBrowser().from("carteira").delete().eq("fundo_id", fundoId);
    if (!error) {
      setAviso(`${t} removido da carteira.`);
      carregar();
    }
  }

  if (user === undefined) return <div className="mx-auto max-w-6xl px-6 py-16 text-muted">Carregando...</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <h1 className="font-display text-5xl uppercase tracking-wide text-ink">Minha carteira</h1>
        <p className="mt-4 text-muted">
          Entre para montar sua carteira e ver valor atual, resultado, renda mensal estimada e o número mágico de cada fundo.
        </p>
        <Link href="/entrar?next=/carteira" className="mt-6 inline-block rounded-lg bg-brand px-6 py-3 font-bold text-white">
          Entrar com Google
        </Link>
      </div>
    );
  }

  const editando = entradas?.some((p) => p.ticker === ticker.trim().toUpperCase());

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <h1 className="font-display text-6xl uppercase leading-none tracking-wide text-ink">Minha carteira</h1>
      <p className="mb-6 mt-2 text-muted">Informe seus fundos, a quantidade de cotas e o preço médio. Só você vê estes dados.</p>

      <ContaNav />

      {/* Formulário */}
      <form id="form-carteira" onSubmit={salvar} className="rounded-2xl border border-line p-5">
        <div className="grid gap-4 md:grid-cols-[1.2fr_1fr_1fr_1fr_auto] md:items-end">
          <label className="text-sm text-muted">
            Fundo
            <input
              list="fundos-opcoes"
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              placeholder="Ex.: HGLG11"
              autoComplete="off"
              className="mt-1 w-full rounded-lg border p-3 text-ink"
            />
            <datalist id="fundos-opcoes">
              {opcoes.map((o) => (
                <option key={o.id} value={o.ticker}>
                  {o.nome ?? ""}
                </option>
              ))}
            </datalist>
          </label>
          <label className="text-sm text-muted">
            Quantidade de cotas
            <input
              inputMode="numeric"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              placeholder="Ex.: 100"
              className="mt-1 w-full rounded-lg border p-3 text-ink"
            />
          </label>
          <label className="text-sm text-muted">
            Preço médio por cota (R$)
            <input
              inputMode="decimal"
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
              placeholder="Ex.: 98,50"
              className="mt-1 w-full rounded-lg border p-3 text-ink"
            />
          </label>
          <label className="text-sm text-muted">
            Comprei em <span className="text-xs">(opcional)</span>
            <input
              type="date"
              value={dataCompra}
              max={hoje}
              onChange={(e) => setDataCompra(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 text-ink"
            />
          </label>
          <button disabled={salvando} className="rounded-lg bg-brand px-6 py-3 font-bold text-white disabled:opacity-60">
            {salvando ? "Salvando..." : editando ? "Atualizar" : "Adicionar"}
          </button>
        </div>
        <p className="mt-3 text-xs text-muted">
          A data da primeira compra serve para somar os dividendos que você já recebeu e mostrar o rendimento com dividendos.
        </p>
        {erroForm && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {erroForm}
          </p>
        )}
        {aviso && <p className="mt-3 text-sm text-brand">{aviso}</p>}
      </form>

      {erroCarga && (
        <p role="alert" className="mt-6 text-red-700">
          {erroCarga}
        </p>
      )}

      {resumo === null ? (
        <p className="mt-10 text-muted">Carregando sua carteira...</p>
      ) : resumo.posicoes.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-line bg-surface p-8 text-center">
          <p className="text-lg font-semibold text-ink">Sua carteira está vazia.</p>
          <p className="mt-2 text-muted">Adicione o primeiro fundo no formulário acima.</p>
        </div>
      ) : (
        <>
          {/* Resumo */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Resumo titulo="Valor atual" valor={brl(resumo.valorAtual)} detalhe={`Investido: ${brl(resumo.investido)}`} />
            <Resumo
              titulo="Resultado"
              valor={brl(resumo.resultado)}
              detalhe={pct(resumo.resultadoPct, true)}
              cor={corResultado(resumo.resultado)}
              nota="Só variação da cota, sem os dividendos recebidos."
            />
            <Resumo
              titulo="Rendimento com dividendos"
              valor={brl(resumo.resultadoComDividendos)}
              detalhe={
                resumo.resultadoComDividendos == null
                  ? "Informe a data da compra"
                  : `${pct(resumo.resultadoComDividendosPct, true)} · recebidos ${brl(resumo.dividendosRecebidos)}`
              }
              cor={corResultado(resumo.resultadoComDividendos)}
              nota={
                resumo.resultadoComDividendos == null
                  ? "Edite cada fundo e preencha \"Comprei em\" para somar os dividendos já recebidos."
                  : resumo.semDataCompra.length > 0
                    ? `Considera só os fundos com data da compra. Sem data: ${resumo.semDataCompra.join(", ")}.`
                    : "Variação da cota + dividendos recebidos desde a compra."
              }
            />
            <Resumo
              titulo="Renda mensal estimada"
              valor={brl(resumo.rendaMensal)}
              detalhe="Cotas × último dividendo"
              cor="text-brand"
            />
            <Resumo
              titulo="Rendimento sobre o custo"
              valor={pct(resumo.yieldSobreCusto)}
              detalhe="ao ano, sobre o valor investido"
            />
          </div>

          {resumo.historicoParcial.length > 0 && (
            <p className="mt-3 text-xs text-muted">
              Dividendos incompletos: a compra é anterior ao histórico que o FIIPro tem desses fundos, então só entram os
              pagamentos a partir de{" "}
              {resumo.historicoParcial
                .map((h) => `${h.desde ? formatDateBR(h.desde) : "data desconhecida"} (${h.ticker})`)
                .join(", ")}
              .
            </p>
          )}

          {resumo.semCotacao.length > 0 && (
            <p className="mt-3 text-xs text-muted">
              Sem cotação no momento (fora do valor atual e do resultado): {resumo.semCotacao.join(", ")}.
            </p>
          )}

          {/* Posições */}
          <div className="mt-8 overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[1080px] text-sm">
              <thead className="bg-surface text-left text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Fundo</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Cotas</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Preço médio</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Cotação</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Valor atual</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Resultado</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Com dividendos</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Renda/mês</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Número mágico</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Peso</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {resumo.posicoes.map((p) => (
                  <tr key={p.fundo_id} className="border-t border-line">
                    <td className="px-4 py-3">
                      <Link href={`/fundos/${p.ticker}`} className="font-bold text-ink hover:text-brand">
                        {p.ticker}
                      </Link>
                      <div className="max-w-[200px] truncate text-xs text-muted">{p.segmento}</div>
                    </td>
                    <td className="px-4 py-3 text-right">{p.quantidade.toLocaleString("pt-BR")}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">{brl(p.precoMedio)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">{brl(p.cotacao)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{brl(p.valorAtual)}</td>
                    <td className={`whitespace-nowrap px-4 py-3 text-right ${corResultado(p.resultado)}`}>
                      {brl(p.resultado)}
                      <div className="text-xs">{pct(p.resultadoPct, true)}</div>
                    </td>
                    <td className={`whitespace-nowrap px-4 py-3 text-right ${corResultado(p.resultadoComDividendos)}`}>
                      {p.dataCompra == null ? (
                        <button type="button" onClick={() => editar(p.fundo_id)} className="text-xs text-muted underline hover:text-brand">
                          Informar data
                        </button>
                      ) : (
                        <>
                          {brl(p.resultadoComDividendos)}
                          <div className="text-xs">{pct(p.resultadoComDividendosPct, true)}</div>
                          <div className="text-xs text-muted">
                            {p.recebidos?.pagamentos ?? 0} pag. · {brl(p.recebidos?.total)}
                          </div>
                        </>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-brand">{brl(p.rendaMensal)}</td>
                    <td className="px-4 py-3 text-right">
                      {p.numeroMagico == null ? (
                        "--"
                      ) : p.faltamParaMagico === 0 ? (
                        <span className="font-semibold text-brand">Atingido ({p.numeroMagico})</span>
                      ) : (
                        <>
                          {p.numeroMagico.toLocaleString("pt-BR")}
                          <div className="text-xs text-muted">faltam {p.faltamParaMagico?.toLocaleString("pt-BR")}</div>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">{pct(p.peso)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-xs">
                      <button type="button" onClick={() => editar(p.fundo_id)} className="text-muted hover:text-brand">
                        Editar
                      </button>
                      <button type="button" onClick={() => remover(p.fundo_id, p.ticker)} className="ml-3 text-muted hover:text-red-700">
                        Remover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            {/* Segmentos */}
            <section>
              <h2 className="text-xl font-bold text-ink">Divisão por segmento</h2>
              <ul className="mt-4 space-y-3">
                {resumo.porSegmento.map((s) => (
                  <li key={s.segmento}>
                    <div className="flex justify-between text-sm">
                      <span className="text-ink">{s.segmento}</span>
                      <span className="text-muted">
                        {pct(s.peso)} · {brl(s.valor)}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface" aria-hidden="true">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(1, s.peso)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Próximos pagamentos */}
            <section>
              <h2 className="text-xl font-bold text-ink">Próximos pagamentos anunciados</h2>
              {pagamentos.length === 0 ? (
                <p className="mt-4 text-sm text-muted">Nenhum pagamento anunciado para os seus fundos por enquanto.</p>
              ) : (
                <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
                  {pagamentos.map((pg, i) => (
                    <li key={`${pg.ticker}-${pg.data_pagamento}-${i}`} className="flex items-center justify-between px-4 py-3 text-sm">
                      <div>
                        <span className="font-bold text-ink">{pg.ticker}</span>{" "}
                        <span className="text-muted">em {formatDateBR(pg.data_pagamento)}</span>
                        <div className="text-xs text-muted">
                          R$ {formatDividend(pg.valorPorCota)} por cota
                          {pg.data_corte ? ` · data-com ${formatDateBR(pg.data_corte)}` : ""}
                        </div>
                      </div>
                      <span className="font-semibold text-brand">{brl(pg.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-muted">Total calculado com a quantidade de cotas que você tem hoje.</p>
            </section>
          </div>

          <p className="mt-10 text-xs text-muted">
            Valores estimados com a cotação do último pregão e o último dividendo pago; não são previsão nem recomendação. O
            preço médio, a quantidade e a data da compra são informados por você. Os dividendos recebidos usam a quantidade
            atual em todos os pagamentos desde a compra (compras e vendas no meio do caminho não entram).
          </p>
        </>
      )}
    </div>
  );
}

function Resumo({ titulo, valor, detalhe, cor = "", nota }: { titulo: string; valor: string; detalhe?: string; cor?: string; nota?: string }) {
  return (
    <div className="rounded-2xl border border-line p-5">
      <p className="text-sm text-muted">{titulo}</p>
      <p className={`mt-1 text-2xl font-bold ${cor || "text-ink"}`}>{valor}</p>
      {detalhe && <p className={`mt-1 text-sm ${cor || "text-muted"}`}>{detalhe}</p>}
      {nota && <p className="mt-2 text-xs text-muted">{nota}</p>}
    </div>
  );
}
