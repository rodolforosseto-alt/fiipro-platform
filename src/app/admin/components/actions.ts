"use server";

import { cookies } from "next/headers";

import { revalidatePath } from "next/cache";

import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  createAdminToken,
  passwordMatches,
  requireAdmin,
} from "@/lib/admin-session";

import { getSupabaseAdmin } from "@/lib/supabase-admin";

import {
  fundosParaAtivar,
  MIN_COTISTAS_PADRAO,
  type FundoDesativado,
  type ItemListaApi,
  type ResultadoElegiveis,
} from "@/lib/desativados-elegiveis";

export async function validarAdminSenha(senha: string) {
  if (typeof senha !== "string" || !passwordMatches(senha)) {
    // pequeno atraso para dificultar tentativas em sequência
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { sucesso: false };
  }

  const token = createAdminToken();

  if (!token) {
    return { sucesso: false };
  }

  const cookieStore = await cookies();

  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: ADMIN_SESSION_SECONDS,
    path: "/",
  });

  return { sucesso: true };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Ativa ou desativa um fundo (coluna `ativo`). Não apaga nada: o fundo desativado
 * deixa de aparecer no site e de ser atualizado pelas rotinas de cron.
 */
export async function alterarAtivoFundo(fundoId: string, ativo: boolean) {
  try {
    await requireAdmin();

    if (typeof fundoId !== "string" || !UUID.test(fundoId) || typeof ativo !== "boolean") {
      return { sucesso: false, erro: "Dados inválidos" };
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("fundos").update({ ativo }).eq("id", fundoId);

    if (error) {
      return { sucesso: false, erro: error.message };
    }

    revalidatePath("/admin/dashboard");
    revalidatePath("/fundos");
    revalidatePath("/fundos/[ticker]", "page");
    revalidatePath("/rankings");
    revalidatePath("/sitemap.xml");
    revalidatePath("/");

    return { sucesso: true };
  } catch {
    return { sucesso: false, erro: "Acesso não autorizado" };
  }
}

/**
 * Prévia (só leitura): consulta a lista atual da UseBolsaAI e devolve os fundos desativados
 * que já passaram do limite de cotistas. Não grava nada; a ativação continua pelo botão "Ativar".
 * Uma chamada à API (/fiis/), feita só quando o admin pede.
 */
export async function consultarDesativadosElegiveis(minCotistas: number = MIN_COTISTAS_PADRAO): Promise<
  | ({ sucesso: true; consultadoEm: string; minCotistas: number } & ResultadoElegiveis)
  | { sucesso: false; erro: string }
> {
  try {
    await requireAdmin();
  } catch {
    return { sucesso: false, erro: "Acesso não autorizado" };
  }

  const minimo = Number.isInteger(minCotistas) && minCotistas > 0 && minCotistas <= 10_000_000
    ? minCotistas
    : MIN_COTISTAS_PADRAO;

  const apiKey = process.env.USEBOLSAI_API_KEY;
  if (!apiKey) {
    return { sucesso: false, erro: "Chave da UseBolsaAI não configurada" };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: desativados, error } = await supabase
      .from("fundos")
      .select("id, ticker, nome, numero_cotistas")
      .eq("ativo", false)
      .limit(2000);
    if (error) {
      return { sucesso: false, erro: error.message };
    }

    const response = await fetch("https://api.usebolsai.com/api/v1/fiis/", {
      headers: { "X-API-Key": apiKey, Accept: "application/json" },
      signal: AbortSignal.timeout(30000),
      cache: "no-store",
    });
    if (!response.ok) {
      return { sucesso: false, erro: `UseBolsaAI respondeu HTTP ${response.status}` };
    }
    const body = (await response.json()) as { fiis?: ItemListaApi[] };
    const lista = Array.isArray(body.fiis) ? body.fiis : [];
    if (lista.length < 50) {
      return { sucesso: false, erro: `Lista da UseBolsaAI veio com ${lista.length} fundos; tente de novo mais tarde.` };
    }

    return {
      sucesso: true,
      consultadoEm: new Date().toISOString(),
      minCotistas: minimo,
      ...fundosParaAtivar((desativados ?? []) as FundoDesativado[], lista, minimo),
    };
  } catch (e) {
    return { sucesso: false, erro: e instanceof Error ? e.message : "Erro ao consultar" };
  }
}
