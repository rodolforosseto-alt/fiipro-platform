"use server";

// Envio dos formulários públicos pelo servidor: valida, aplica limites e grava com a chave de
// serviço. Assim a chave pública (anon) deixa de precisar inserir em `contacts` e `feedbacks`
// (migration 202612070001 remove essa permissão, depois que esta versão estiver no ar).
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  LIMITES_FORM,
  pareceRobo,
  validarContato,
  validarFeedback,
  type CamposAntiRobo,
} from "@/lib/form-guard";

export type EnvioResultado = { ok: true } | { ok: false; erro: string };

const ERRO_GENERICO = "Não foi possível enviar agora. Tente de novo em alguns minutos.";
const ERRO_LIMITE = "Recebemos muitas mensagens em pouco tempo. Tente de novo mais tarde.";

type Tabela = "contacts" | "feedbacks";

/** true quando o limite da janela foi atingido (total da tabela ou do mesmo e-mail). */
async function limiteAtingido(tabela: Tabela, email: string | null): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const desde = new Date(Date.now() - LIMITES_FORM.janelaMs).toISOString();

  const total = await supabase
    .from(tabela)
    .select("id", { count: "exact", head: true })
    .gte("created_at", desde);
  if (total.error) throw total.error;
  if ((total.count ?? 0) >= LIMITES_FORM.totalNaJanela) return true;

  if (email) {
    const doEmail = await supabase
      .from(tabela)
      .select("id", { count: "exact", head: true })
      .gte("created_at", desde)
      .eq("email", email);
    if (doEmail.error) throw doEmail.error;
    if ((doEmail.count ?? 0) >= LIMITES_FORM.porEmailNaJanela) return true;
  }

  return false;
}

async function gravar(tabela: Tabela, registro: Record<string, unknown>, email: string | null): Promise<EnvioResultado> {
  try {
    if (await limiteAtingido(tabela, email)) return { ok: false, erro: ERRO_LIMITE };
    const { error } = await getSupabaseAdmin().from(tabela).insert(registro);
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    console.error(`Erro gravando em ${tabela}:`, e);
    return { ok: false, erro: ERRO_GENERICO };
  }
}

export async function enviarContato(entrada: Record<string, unknown> & CamposAntiRobo): Promise<EnvioResultado> {
  // Robô: finge sucesso para não ensinar o que foi barrado.
  if (pareceRobo(entrada, Date.now())) return { ok: true };

  const v = validarContato(entrada);
  if (!v.ok) return v;

  return gravar("contacts", { ...v.dados }, v.dados.email);
}

export async function enviarFeedback(entrada: Record<string, unknown> & CamposAntiRobo): Promise<EnvioResultado> {
  if (pareceRobo(entrada, Date.now())) return { ok: true };

  const v = validarFeedback(entrada);
  if (!v.ok) return v;

  return gravar("feedbacks", { ...v.dados }, v.dados.email);
}
