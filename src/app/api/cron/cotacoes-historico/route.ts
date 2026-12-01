import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 300;

const API_BASE = "https://api.usebolsai.com/api/v1";
const PAGE_SIZE = 500;
const CONCURRENCY = 8;
const UPSERT_CHUNK = 500;
/** Padrão: 12 meses + 10 dias de folga, para o site ter uma cotação no início da janela de 12 meses. */
const DEFAULT_DIAS = 375;
const MAX_DIAS = 1100;
/** Mesma janela da rota diária de cotações. */
const LIQUIDEZ_JANELA_DIAS = 30;
const TICKER = /^[A-Z]{4}\d{2}$/;

type Fund = { id: string; ticker: string };
type ApiPrice = { trade_date?: string; close?: number | string; volume?: number | string; traded_amount?: number | string };
type Row = { fundo_id: string; data: string; valor: string; volume: number | null; valor_negociado: string | null };

function dateOnly(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : value;
}
function price(value: unknown): string | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n.toFixed(8) : null;
}
function volumeOrNull(value: unknown): number | null {
  const n = Number(value);
  return value !== null && value !== undefined && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}
function tradedValue(p: ApiPrice, volume: number | null, close: string): string | null {
  const amount = Number(p.traded_amount);
  if (p.traded_amount !== null && p.traded_amount !== undefined && Number.isFinite(amount) && amount >= 0) return amount.toFixed(2);
  return volume === null ? null : (volume * Number(close)).toFixed(2);
}
function todayBrasilia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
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

async function updateLiquidity(sb: SupabaseClient, fundId: string, lastDate: string) {
  const { data, error } = await sb.from("cotacoes_historico")
    .select("valor_negociado").eq("fundo_id", fundId)
    .gt("data", daysBefore(lastDate, LIQUIDEZ_JANELA_DIAS)).lte("data", lastDate)
    .not("valor_negociado", "is", null);
  if (error) throw new Error(`Leitura da liquidez: ${error.message}`);
  const values = (data ?? []).map((r) => Number((r as { valor_negociado: number | string }).valor_negociado)).filter(Number.isFinite);
  const { error: upError } = await sb.from("fundos").update({
    liquidez_media_diaria: values.length ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)) : null,
    liquidez_dias: values.length,
  }).eq("id", fundId);
  if (upError) throw new Error(`Atualização da liquidez: ${upError.message}`);
}

/**
 * Carga do histórico de cotações (fechamento, volume e valor negociado) pela UseBolsaAI,
 * endpoint /stocks/{ticker}/history (plano Pro). Uma requisição por fundo ativo. Sem cron: execução manual.
 * - Sem parâmetros: prévia (consulta a API e conta, não grava nada).
 * - `?confirmar=1`: grava com upsert por (fundo_id, data), sem apagar nada.
 * - Opcionais: `ticker=HGLG11` (um fundo só), `limite=N` (só os N primeiros fundos), `dias=N` (padrão 375).
 * Depois de gravar, recalcula a liquidez média de 30 dias de cada fundo.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Não autorizado" }, { status: 401 });
  }
  const apiKey = process.env.USEBOLSAI_API_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!apiKey || !url || !serviceKey) {
    return NextResponse.json({ ok: false, error: "Variáveis de ambiente ausentes" }, { status: 500 });
  }

  const params = request.nextUrl.searchParams;
  const confirm = params.get("confirmar") === "1";
  const onlyTicker = params.get("ticker")?.trim().toUpperCase() || null;
  if (onlyTicker && !TICKER.test(onlyTicker)) {
    return NextResponse.json({ ok: false, error: "Ticker inválido" }, { status: 400 });
  }
  const limitParam = Number(params.get("limite"));
  const limit = Number.isInteger(limitParam) && limitParam > 0 ? limitParam : null;
  const diasParam = Number(params.get("dias"));
  const dias = Number.isInteger(diasParam) && diasParam > 0 ? Math.min(diasParam, MAX_DIAS) : DEFAULT_DIAS;

  const today = todayBrasilia();
  const start = daysBefore(today, dias);
  const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const startedAtMs = Date.now();
  const totals = { funds: 0, success: 0, errors: 0, prices: 0, written: 0 };
  const failures: Array<{ ticker: string; error: string }> = [];
  const perFund: Array<{ ticker: string; prices: number; first: string | null; last: string | null }> = [];

  let auditId: string | null = null;
  if (confirm) {
    const { data, error } = await sb.from("importacoes")
      .insert({ tipo: "cotacoes_historico", arquivo_nome: "manual_usebolsai_history", status: "processando", mensagem: `Início ${new Date(startedAtMs).toISOString()}, desde ${start}` })
      .select("id").single();
    if (error || !data) return NextResponse.json({ ok: false, error: error?.message ?? "Falha ao iniciar auditoria" }, { status: 500 });
    auditId = data.id;
  }

  try {
    // Confere a migration de liquidez antes de gravar.
    if (confirm) {
      const { error } = await sb.from("cotacoes_historico").select("valor_negociado").limit(1);
      if (error) throw new Error(`Migration 202612010001 (liquidez) não aplicada: ${error.message}`);
    }

    let funds: Fund[] = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
      let query = sb.from("fundos").select("id,ticker").eq("ativo", true).order("ticker").range(offset, offset + PAGE_SIZE - 1);
      if (onlyTicker) query = query.eq("ticker", onlyTicker);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      funds.push(...((data ?? []) as Fund[]));
      if (!data || data.length < PAGE_SIZE) break;
    }
    if (limit) funds = funds.slice(0, limit);
    totals.funds = funds.length;

    await mapLimit(funds, CONCURRENCY, async (fund) => {
      try {
        const qs = new URLSearchParams({ start, end: today, limit: "5000" });
        const response = await fetch(`${API_BASE}/stocks/${encodeURIComponent(fund.ticker)}/history?${qs}`, {
          headers: { "X-API-Key": apiKey, Accept: "application/json" },
          signal: AbortSignal.timeout(25000), cache: "no-store",
        });
        if (!response.ok) throw new Error(`UseBolsaAI HTTP ${response.status}: ${(await response.text()).slice(0, 180)}`);
        const body = await response.json() as { ticker?: string; prices?: ApiPrice[] };
        if (body.ticker && body.ticker.toUpperCase() !== fund.ticker.toUpperCase()) throw new Error("Ticker divergente no histórico");

        const byDate = new Map<string, Row>();
        for (const p of body.prices ?? []) {
          const data = dateOnly(p.trade_date);
          const close = price(p.close);
          if (!data || !close || data > today) continue;
          const volume = volumeOrNull(p.volume);
          byDate.set(data, { fundo_id: fund.id, data, valor: close, volume, valor_negociado: tradedValue(p, volume, close) });
        }
        const rows = [...byDate.values()].sort((a, b) => (a.data < b.data ? -1 : 1));
        totals.prices += rows.length;
        perFund.push({ ticker: fund.ticker, prices: rows.length, first: rows[0]?.data ?? null, last: rows.at(-1)?.data ?? null });

        if (confirm && rows.length) {
          for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
            const { error } = await sb.from("cotacoes_historico").upsert(rows.slice(i, i + UPSERT_CHUNK), { onConflict: "fundo_id,data" });
            if (error) throw new Error(`UPSERT: ${error.message}`);
          }
          totals.written += rows.length;
          await updateLiquidity(sb, fund.id, rows[rows.length - 1].data);
        }
        totals.success++;
      } catch (error) {
        totals.errors++;
        failures.push({ ticker: fund.ticker, error: error instanceof Error ? error.message : String(error) });
      }
    });

    perFund.sort((a, b) => a.prices - b.prices);
    const durationMs = Date.now() - startedAtMs;
    const status = totals.errors > 0 ? "parcial" : "concluido";
    const result = {
      modo: confirm ? "gravado" : "previa", desde: start, ate: today, duration_ms: durationMs, ...totals,
      // Os fundos com menos pregões aparecem primeiro: ajudam a achar fundos novos ou sem negociação.
      menosPregoes: perFund.slice(0, 15), failures: failures.slice(0, 30),
    };

    if (auditId) {
      const { error } = await sb.from("importacoes").update({
        status, quantidade_registros: totals.funds, registros_processados: totals.success + totals.errors,
        registros_novos: totals.written, registros_erro: totals.errors, duracao_ms: durationMs,
        mensagem: JSON.stringify({ ...result, menosPregoes: undefined }), finalizado_em: new Date().toISOString(),
      }).eq("id", auditId);
      if (error) throw new Error(`Falha ao finalizar auditoria: ${error.message}`);
    }
    return NextResponse.json({ status: status === "concluido" ? "success" : "partial", ...result }, { status: status === "concluido" ? 200 : 207 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (auditId) await sb.from("importacoes").update({ status: "erro", mensagem: message, finalizado_em: new Date().toISOString() }).eq("id", auditId);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
