// Registra a chegada de um visitante por link de campanha (utm_*), na tabela acessos_campanhas.
// Chamado pelo navegador (RegistrarCampanha) uma vez por sessão e campanha.
// Grava com a chave de serviço, só no servidor; a anon não tem acesso à tabela.
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { validarVisitaCampanha } from "@/lib/campanha";

export async function POST(request: Request) {
  let dados: Record<string, unknown>;
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return new Response(null, { status: 400 });
    }
    dados = body as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }

  const visita = validarVisitaCampanha(dados);
  if (!visita) {
    return new Response(null, { status: 400 });
  }

  try {
    const { error } = await getSupabaseAdmin().from("acessos_campanhas").insert(visita);
    if (error) {
      console.error("Erro registrando visita de campanha:", JSON.stringify(error, null, 2));
    }
  } catch (e) {
    // Melhor esforço: a contagem nunca atrapalha o site.
    console.error("Erro registrando visita de campanha:", e);
  }

  return new Response(null, { status: 204 });
}
