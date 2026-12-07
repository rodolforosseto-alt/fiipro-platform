// Exclusão da conta pelo próprio usuário (LGPD). O navegador manda o token da sessão;
// o servidor confirma quem é e apaga o usuário com a chave de serviço. Os favoritos
// saem junto (on delete cascade na tabela favoritos).
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return new Response(null, { status: 401 });

  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return new Response(null, { status: 401 });

  const { error: erroExclusao } = await admin.auth.admin.deleteUser(data.user.id);
  if (erroExclusao) {
    console.error("Erro excluindo conta:", erroExclusao);
    return new Response(null, { status: 500 });
  }

  return new Response(null, { status: 204 });
}
