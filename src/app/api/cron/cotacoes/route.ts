import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 300;

const API_BASE = "https://api.usebolsai.com/api/v1";
const PAGE_SIZE = 500;
const CONCURRENCY = 8;
/** Janela da média de liquidez (dias corridos). */
const LIQUIDEZ_JANELA_DIAS = 30;

type Fund = { id: string; ticker: string };
type Quote = { ticker?: string; trade_date?: string; close?: number | string; volume?: number; traded_amount?: number };

function dateOnly(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : value;
}
function price(value: unknown): string | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n.toFixed(8) : null;
}
/** Quantidade inteira de cotas negociadas, ou null. */
function volumeOrNull(value: unknown): number | null {
  const n = Number(value);
  return value !== null && value !== undefined && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}
/** Valor negociado em R$: traded_amount da API; se ausente, volume x fechamento. */
function tradedValue(q: Quote, volume: number | null, close: string): string | null {
  const amount = Number(q.traded_amount);
  if (q.traded_amount !== null && q.traded_amount !== undefined && Number.isFinite(amount) && amount >= 0) return amount.toFixed(2);
  return volume === null ? null : (volume * Number(close)).toFixed(2);
}
function daysBefore(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}
async function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) { const i = cursor++; if (i >= items.length) return; await fn(items[i]); }
  }));
}
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ ok: false, error: "Não autorizado" }, { status: 401 });
  const apiKey = process.env.USEBOLSAI_API_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!apiKey || !url || !serviceKey) return NextResponse.json({ ok: false, error: "Variáveis de ambiente ausentes" }, { status: 500 });

  const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const startedAtMs = Date.now();
  const start = new Date(startedAtMs).toISOString();
  const totals = { funds: 0, success: 0, errors: 0, inserted: 0, updated: 0, unchanged: 0, review: 0, unavailable: 0 };
  const failures: Array<{ ticker: string; error: string }> = [];
  // Ticker sem cobertura na UseBolsaAI (HTTP 404): igual às rotas de dividendos e indicadores,
  // não é falha técnica e não deixa a execução "parcial". O fundo fica sem cotação nova.
  const unavailable: Array<{ ticker: string; reason: string }> = [];
  const tradeDates: Record<string, number> = {};
  const { data: importRow, error: auditError } = await sb.from("importacoes")
    .insert({ tipo: "cotacoes", arquivo_nome: "vercel_cron_usebolsai", status: "processando", mensagem: `Início ${start}` })
    .select("id").single();
  if (auditError || !importRow) return NextResponse.json({ ok: false, error: auditError?.message ?? "Falha ao iniciar auditoria" }, { status: 500 });

  try {
    const funds: Fund[] = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, error } = await sb.from("fundos").select("id,ticker").eq("ativo", true).order("ticker").range(offset, offset + PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      funds.push(...((data ?? []) as Fund[]));
      if (!data || data.length < PAGE_SIZE) break;
    }
    totals.funds = funds.length;

    // Liquidez só é gravada depois da migration 202612010001. Sem as colunas, a rota segue como antes.
    const { error: liquidityProbe } = await sb.from("cotacoes_historico").select("valor_negociado").limit(1);
    const liquidityEnabled = !liquidityProbe;
    await mapLimit(funds, CONCURRENCY, async (fund) => {
      try {
        const response = await fetch(`${API_BASE}/stocks/${encodeURIComponent(fund.ticker)}/quote`, {
          headers: { "X-API-Key": apiKey, Accept: "application/json" },
          signal: AbortSignal.timeout(18000), cache: "no-store",
        });
        if (response.status === 404) {
          unavailable.push({ ticker: fund.ticker, reason: "TICKER_NAO_COBERTO_PELA_USEBOLSAI" });
          totals.unavailable++;
          return;
        }
        if (!response.ok) throw new Error(`UseBolsaAI HTTP ${response.status}: ${(await response.text()).slice(0, 180)}`);
        const q = await response.json() as Quote;
        if (q.ticker?.toUpperCase() !== fund.ticker.toUpperCase()) throw new Error("Ticker divergente na cotação");
        const tradeDate = dateOnly(q.trade_date);
        const close = price(q.close);
        if (!tradeDate || !close) throw new Error("Data do pregão ou fechamento inválido");
        tradeDates[tradeDate] = (tradeDates[tradeDate] ?? 0) + 1;

        const volume = volumeOrNull(q.volume);
        const negotiated = tradedValue(q, volume, close);
        const liquidityFields = liquidityEnabled ? { volume, valor_negociado: negotiated } : {};

        const { data: old, error: readError } = await sb.from("cotacoes_historico")
          .select(liquidityEnabled ? "id,valor,valor_negociado" : "id,valor").eq("fundo_id", fund.id).eq("data", tradeDate).maybeSingle();
        if (readError) throw new Error(`Leitura do histórico: ${readError.message}`);
        const oldRow = old as { id: string; valor: number | string; valor_negociado?: number | string | null } | null;
        const oldNegotiated = oldRow?.valor_negociado == null ? null : Number(oldRow.valor_negociado).toFixed(2);

        if (!oldRow) {
          const { error } = await sb.from("cotacoes_historico").insert({ fundo_id: fund.id, data: tradeDate, valor: close, ...liquidityFields });
          if (error?.code === "23505") { totals.review++; }
          else if (error) throw new Error(`INSERT: ${error.message}`);
          else totals.inserted++;
        } else if (price(oldRow.valor) === close && (!liquidityEnabled || oldNegotiated === negotiated)) {
          totals.unchanged++;
        } else {
          const { error } = await sb.from("cotacoes_historico").update({ valor: close, ...liquidityFields }).eq("id", oldRow.id);
          if (error) throw new Error(`UPDATE: ${error.message}`);
          totals.updated++;
        }

        // Média de liquidez dos últimos 30 dias, só com pregões que têm valor negociado.
        let liquidityAverage: Record<string, number | null> = {};
        if (liquidityEnabled) {
          const { data: recent, error: liqError } = await sb.from("cotacoes_historico")
            .select("valor_negociado").eq("fundo_id", fund.id)
            .gt("data", daysBefore(tradeDate, LIQUIDEZ_JANELA_DIAS)).lte("data", tradeDate)
            .not("valor_negociado", "is", null);
          if (liqError) throw new Error(`Leitura da liquidez: ${liqError.message}`);
          const values = (recent ?? []).map((r) => Number((r as { valor_negociado: number | string }).valor_negociado)).filter(Number.isFinite);
          liquidityAverage = {
            liquidez_media_diaria: values.length ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)) : null,
            liquidez_dias: values.length,
          };
        }

        // Atualiza a cotação corrente exibida na tabela fundos.
        const { error: fundUpdateError } = await sb.from("fundos").update({
          cotacao: close, ultima_atualizacao: new Date().toISOString(), fonte_dados: "UseBolsaAI", ...liquidityAverage,
        }).eq("id", fund.id);
        if (fundUpdateError) throw new Error(`Atualização do fundo: ${fundUpdateError.message}`);
        totals.success++;
      } catch (error) {
        totals.errors++;
        failures.push({ ticker: fund.ticker, error: error instanceof Error ? error.message : String(error) });
      }
    });
    const end = new Date().toISOString();
    const durationMs = Date.now() - startedAtMs;
    const status = totals.errors > 0 || totals.review > 0 ? "parcial" : "concluido";
    const message = JSON.stringify({ ...totals, liquidez: liquidityEnabled, tradeDates, failures: failures.slice(0, 30), unavailable: unavailable.slice(0, 30) });
    const { error } = await sb.from("importacoes").update({
      status, quantidade_registros: totals.funds, registros_processados: totals.success + totals.errors + totals.unavailable,
      registros_novos: totals.inserted, registros_atualizados: totals.updated,
      registros_duplicados: totals.unchanged, registros_erro: totals.errors + totals.review,
      registros_sem_alteracao: totals.unchanged, duracao_ms: durationMs,
      mensagem: message, finalizado_em: end,
    }).eq("id", importRow.id);
    if (error) throw new Error(`Falha ao finalizar auditoria: ${error.message}`);
    return NextResponse.json({ status: status === "concluido" ? "success" : "partial", startedAt: start, finishedAt: end, duration_ms: durationMs, ...totals, tradeDates, failures, unavailable }, { status: status === "concluido" ? 200 : 207 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await sb.from("importacoes").update({ status: "erro", mensagem: message, finalizado_em: new Date().toISOString() }).eq("id", importRow.id);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
