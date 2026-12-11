"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/features/auth/AuthProvider";
import { ContaNav } from "@/features/auth/ContaNav";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import { formatDateBR, formatDecimal, formatDividend, formatPercent } from "@/lib/format";
import { hojeBrasilia } from "@/lib/fund-calcs";

interface FundoFavorito {
  id: string;
  ticker: string;
  nome: string | null;
  segmento: string | null;
  cotacao: number | null;
  ultimo_dividendo: number | null;
  dy_12m: number | null;
  pvp: number | null;
}

interface ProximoPagamento {
  data_corte: string | null;
  data_pagamento: string;
  valor: number;
}

/** Data AAAA-MM-DD menos N dias. */
function diasAntes(data: string, dias: number): string {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0, 10);
}

export function MeusFundosClient() {
  const { user, sair } = useAuth();
  const [fundos, setFundos] = useState<FundoFavorito[] | null>(null);
  const [proximos, setProximos] = useState<Map<string, ProximoPagamento>>(new Map());
  const [ultimos, setUltimos] = useState<Map<string, ProximoPagamento>>(new Map());
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    const supabase = getSupabaseBrowser();
    const { data, error } = await supabase
      .from("favoritos")
      .select("created_at, fundos (id, ticker, nome, segmento, cotacao, ultimo_dividendo, dy_12m, pvp)")
      .order("created_at", { ascending: false });

    if (error) {
      setErro("Não foi possível carregar seus fundos agora.");
      setFundos([]);
      return;
    }

    const lista = (data ?? [])
      .map((r) => (Array.isArray(r.fundos) ? r.fundos[0] : r.fundos) as FundoFavorito | null)
      .filter((f): f is FundoFavorito => Boolean(f))
      .sort((a, b) => a.ticker.localeCompare(b.ticker, "pt-BR"));
    setFundos(lista);

    if (lista.length === 0) return;

    const ids = lista.map((f) => f.id);
    const hoje = hojeBrasilia();

    // Próximo pagamento já anunciado de cada fundo (data de pagamento a partir de hoje) e o último
    // já pago (até 120 dias atrás), mostrado enquanto não houver um novo anunciado.
    // 9999-12-31 é o padrão da B3 para "a definir" e não entra.
    const [{ data: divs }, { data: pagos }] = await Promise.all([
      supabase
        .from("dividendos")
        .select("fundo_id, data_corte, data_pagamento, valor")
        .in("fundo_id", ids)
        .gte("data_pagamento", hoje)
        .lt("data_pagamento", "9999-01-01")
        .order("data_pagamento", { ascending: true }),
      supabase
        .from("dividendos")
        .select("fundo_id, data_corte, data_pagamento, valor")
        .in("fundo_id", ids)
        .lt("data_pagamento", hoje)
        .gte("data_pagamento", diasAntes(hoje, 120))
        .order("data_pagamento", { ascending: false }),
    ]);

    const mapa = new Map<string, ProximoPagamento>();
    for (const d of divs ?? []) {
      if (!mapa.has(d.fundo_id)) mapa.set(d.fundo_id, d);
    }
    setProximos(mapa);

    const mapaUltimos = new Map<string, ProximoPagamento>();
    for (const d of pagos ?? []) {
      if (!mapaUltimos.has(d.fundo_id)) mapaUltimos.set(d.fundo_id, d);
    }
    setUltimos(mapaUltimos);
  }, []);

  useEffect(() => {
    if (user) carregar();
  }, [user, carregar]);

  async function remover(fundoId: string) {
    const { error } = await getSupabaseBrowser().from("favoritos").delete().eq("fundo_id", fundoId);
    if (!error) setFundos((atual) => (atual ?? []).filter((f) => f.id !== fundoId));
  }

  if (user === undefined) {
    return <div className="mx-auto max-w-6xl px-6 py-16 text-muted">Carregando...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <h1 className="font-display text-5xl uppercase tracking-wide text-ink">Meus fundos</h1>
        <p className="mt-4 text-muted">Entre para ver e salvar seus fundos favoritos.</p>
        <Link href="/entrar?next=/meus-fundos" className="mt-6 inline-block rounded-lg bg-brand px-6 py-3 font-bold text-white">
          Entrar com Google
        </Link>
      </div>
    );
  }

  const nome = (user.user_metadata?.full_name as string | undefined) ?? user.email;

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-6xl uppercase leading-none tracking-wide text-ink">Meus fundos</h1>
          <p className="mt-2 text-muted">Olá, {nome}.</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <button type="button" onClick={sair} className="text-muted hover:text-brand">
            Sair
          </button>
        </div>
      </div>

      <div className="mt-6">
        <ContaNav />
      </div>

      {erro && (
        <p role="alert" className="mt-6 text-red-700">
          {erro}
        </p>
      )}

      {fundos === null ? (
        <p className="mt-10 text-muted">Carregando seus fundos...</p>
      ) : fundos.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-line bg-surface p-8 text-center">
          <p className="text-lg font-semibold text-ink">Você ainda não favoritou nenhum fundo.</p>
          <p className="mt-2 text-muted">Abra a página de um fundo e toque em &quot;Favoritar&quot;.</p>
          <Link href="/fundos" className="mt-6 inline-block rounded-lg bg-brand px-6 py-3 font-bold text-white">
            Explorar fundos
          </Link>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-surface text-left text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Fundo</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Cotação</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Últ. dividendo</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">DY 12m</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">P/VP</th>
                <th scope="col" className="px-4 py-3 font-medium">Pagamento</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {fundos.map((f) => {
                const p = proximos.get(f.id);
                const u = p ? undefined : ultimos.get(f.id);
                return (
                  <tr key={f.id} className="border-t border-line">
                    <td className="px-4 py-3">
                      <Link href={`/fundos/${f.ticker}`} className="font-bold text-ink hover:text-brand">
                        {f.ticker}
                      </Link>
                      <div className="max-w-[240px] truncate text-xs text-muted">
                        {f.nome}
                        {f.segmento ? ` · ${f.segmento}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">{f.cotacao != null ? `R$ ${formatDecimal(f.cotacao)}` : "--"}</td>
                    <td className="px-4 py-3 text-right">
                      {f.ultimo_dividendo != null ? `R$ ${formatDividend(f.ultimo_dividendo)}` : "--"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-brand">{formatPercent(f.dy_12m)}</td>
                    <td className="px-4 py-3 text-right">{formatDecimal(f.pvp)}</td>
                    <td className="px-4 py-3">
                      {p ? (
                        <>
                          <div className="text-xs font-semibold uppercase tracking-wide text-brand">Próximo</div>
                          <span className="font-semibold">R$ {formatDividend(p.valor)}</span> em {formatDateBR(p.data_pagamento)}
                          {p.data_corte && <div className="text-xs text-muted">Data-com: {formatDateBR(p.data_corte)}</div>}
                        </>
                      ) : u ? (
                        <>
                          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Último pago</div>
                          <span>R$ {formatDividend(u.valor)}</span> em {formatDateBR(u.data_pagamento)}
                          <div className="text-xs text-muted">Próximo ainda não anunciado</div>
                        </>
                      ) : (
                        <span className="text-muted">Sem pagamentos recentes</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => remover(f.id)} className="text-xs text-muted hover:text-red-700">
                        Remover
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
