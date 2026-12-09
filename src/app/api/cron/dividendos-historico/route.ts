import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

const API_BASE = "https://api.usebolsai.com/api/v1";
const SOURCE = "UseBolsaAI";
const PAGE_SIZE = 1000;
const CONCURRENCY = 8;
const INSERT_CHUNK = 500;
/** Testado pelo usuário em 09/12/2026: a API devolve 5 anos sem problema. */
const DEFAULT_ANOS = 5;
const MAX_ANOS = 10;
const TICKER = /^[A-Z]{4}\d{2}$/;

type DbClient = SupabaseClient<any, "public", "public", any, any>;
type Fund = { id: string; ticker: string };
type Payment = { payment_date?: string | null; record_date?: string | null; value_per_share?: number | string | null };
type DbRow = { data_pagamento: string; data_corte: string | null; valor: number | string };
type NewRow = { fundo_id: string; data_pagamento: string; data_corte: string; valor: string; fonte_dados: string; ultima_atualizacao: string };

function normalizeDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  if (value.startsWith("9999-") || value.startsWith("0000-")) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : value;
}
/** Mesmo formato da rota diária (8 casas), para comparar valores com o banco. */
function normalizeValue(value: unknown): string | null {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n.toFixed(8) : null;
}
/** Mesmo início de janela da rota diária de dividendos (hoje menos 1 ano, em UTC). */
function dateOneYearAgo(date: Date): string {
  const copy = new Date(date);
  copy.setUTCFullYear(copy.getUTCFullYear() - 1);
  return copy.toISOString().slice(0, 10);
}
async function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) { const i = cursor++; if (i >= items.length) return; await fn(items[i]); }
  }));
}

async function oldRows(sb: DbClient, fundId: string, cutoff: string): Promise<DbRow[]> {
  const rows: DbRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await sb.from("dividendos")
      .select("data_pagamento,data_corte,valor").eq("fundo_id", fundId).lt("data_pagamento", cutoff)
      .order("data_pagamento").range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(`Supabase SELECT: ${error.message}`);
    rows.push(...((data ?? []) as DbRow[]));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

/**
 * Carga do histórico longo de dividendos pela UseBolsaAI (/fiis/{ticker}/distributions?years=N).
 * Sem cron: execução manual. Complementa a rota diária, que só trabalha a janela de 12 meses.
 * - Só mexe em pagamentos ANTERIORES ao início da janela da rota diária (hoje − 1 ano), para não
 *   interferir na sincronização diária, na detecção de órfãos nem nas retificações.
 * - Só insere o que falta. Nunca altera nem apaga registros existentes.
 * - Pagamento que já existe com a mesma data e data-com mas valor diferente vai para revisão, sem gravar.
 * - Sem parâmetros: prévia (consulta a API e conta, não grava nada). `?confirmar=1` grava.
 * - Opcionais: `ticker=HGLG11`, `limite=N` (só os N primeiros fundos), `anos=N` (padrão 5, máximo 10).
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
  const anosParam = Number(params.get("anos"));
  const anos = Number.isInteger(anosParam) && anosParam > 0 ? Math.min(anosParam, MAX_ANOS) : DEFAULT_ANOS;

  const cutoff = dateOneYearAgo(new Date());
  const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } }) as DbClient;
  const startedAtMs = Date.now();
  const totals = { funds: 0, success: 0, errors: 0, api_antigos: 0, ja_existem: 0, novos: 0, gravados: 0, revisao: 0, invalidos: 0 };
  const failures: Array<{ ticker: string; error: string }> = [];
  const reviews: Array<Record<string, unknown>> = [];
  const perFund: Array<{ ticker: string; novos: number; desde: string | null }> = [];

  let auditId: string | null = null;
  if (confirm) {
    const { data, error } = await sb.from("importacoes")
      .insert({ tipo: "dividendos_historico", arquivo_nome: "manual_usebolsai_distributions", status: "processando", mensagem: `Início ${new Date(startedAtMs).toISOString()}, ${anos} anos, antes de ${cutoff}` })
      .select("id").single();
    if (error || !data) return NextResponse.json({ ok: false, error: error?.message ?? "Falha ao iniciar auditoria" }, { status: 500 });
    auditId = data.id;
  }

  try {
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
        const apiUrl = new URL(`${API_BASE}/fiis/${encodeURIComponent(fund.ticker)}/distributions`);
        apiUrl.searchParams.set("years", String(anos));
        const response = await fetch(apiUrl, {
          headers: { "X-API-Key": apiKey, Accept: "application/json" },
          signal: AbortSignal.timeout(25_000), cache: "no-store",
        });
        if (response.status === 404) {
          // Mesmo tratamento da rota diária para fundos sem cobertura (ex.: CARE11): não é falha.
          totals.success++;
          perFund.push({ ticker: fund.ticker, novos: 0, desde: null });
          return;
        }
        if (!response.ok) throw new Error(`UseBolsaAI HTTP ${response.status}: ${(await response.text()).slice(0, 180)}`);
        const body = (await response.json()) as { ticker?: string; payments?: Payment[] };
        if (body.ticker?.toUpperCase() !== fund.ticker || !Array.isArray(body.payments)) {
          throw new Error("Resposta da UseBolsaAI inválida ou ticker divergente.");
        }

        const existing = await oldRows(sb, fund.id, cutoff);
        const byUnique = new Set(existing.map((r) => `${r.data_pagamento}|${normalizeValue(r.valor) ?? String(r.valor)}`));
        const byEvent = new Map(existing.map((r) => [`${r.data_pagamento}|${r.data_corte ?? ""}`, r]));

        const novos = new Map<string, NewRow>();
        const agora = new Date().toISOString();
        for (const p of body.payments) {
          const paymentDate = normalizeDate(p.payment_date);
          if (!paymentDate || paymentDate >= cutoff) continue; // janela da rota diária fica com ela
          totals.api_antigos++;
          const recordDate = normalizeDate(p.record_date);
          const value = normalizeValue(p.value_per_share);
          if (!recordDate || !value) { totals.invalidos++; continue; }

          const uniqueKey = `${paymentDate}|${value}`;
          if (byUnique.has(uniqueKey)) { totals.ja_existem++; continue; }
          const sameEvent = byEvent.get(`${paymentDate}|${recordDate}`);
          if (sameEvent) {
            totals.revisao++;
            reviews.push({ ticker: fund.ticker, data_pagamento: paymentDate, data_corte: recordDate, valor_api: value, valor_banco: sameEvent.valor, motivo: "VALOR_DIFERENTE_NO_BANCO" });
            continue;
          }
          novos.set(uniqueKey, { fundo_id: fund.id, data_pagamento: paymentDate, data_corte: recordDate, valor: value, fonte_dados: SOURCE, ultima_atualizacao: agora });
        }

        const rows = [...novos.values()].sort((a, b) => (a.data_pagamento < b.data_pagamento ? -1 : 1));
        totals.novos += rows.length;
        perFund.push({ ticker: fund.ticker, novos: rows.length, desde: rows[0]?.data_pagamento ?? existing[0]?.data_pagamento ?? null });

        if (confirm && rows.length) {
          for (let i = 0; i < rows.length; i += INSERT_CHUNK) {
            const { error } = await sb.from("dividendos").insert(rows.slice(i, i + INSERT_CHUNK));
            if (error) throw new Error(`INSERT: ${error.message}`);
          }
          totals.gravados += rows.length;
        }
        totals.success++;
      } catch (error) {
        totals.errors++;
        failures.push({ ticker: fund.ticker, error: error instanceof Error ? error.message : String(error) });
      }
    });

    perFund.sort((a, b) => a.novos - b.novos);
    const durationMs = Date.now() - startedAtMs;
    const status = totals.errors > 0 ? "parcial" : "concluido";
    const result = {
      modo: confirm ? "gravado" : "previa", anos, antes_de: cutoff, duration_ms: durationMs, ...totals,
      // Fundos com menos pagamentos novos primeiro: ajudam a achar fundos novos ou sem histórico na API.
      menosNovos: perFund.slice(0, 15), revisoes: reviews.slice(0, 30), failures: failures.slice(0, 30),
    };

    if (auditId) {
      const { error } = await sb.from("importacoes").update({
        status, quantidade_registros: totals.funds, registros_processados: totals.success + totals.errors,
        registros_novos: totals.gravados, registros_erro: totals.errors, duracao_ms: durationMs,
        mensagem: JSON.stringify({ ...result, menosNovos: undefined }), finalizado_em: new Date().toISOString(),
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
