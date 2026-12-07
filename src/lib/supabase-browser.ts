"use client";

// Cliente do Supabase para o navegador, com sessão do usuário (login com Google).
// A sessão fica no armazenamento do navegador e vai junto em cada consulta, então o RLS do
// banco garante que cada usuário só veja e altere os próprios dados.
// O cliente de src/lib/supabase.ts continua sendo o das leituras públicas no servidor.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | null = null;

export function getSupabaseBrowser(): SupabaseClient {
  if (!cliente) {
    cliente = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: "fiipro-auth",
      },
    });
  }
  return cliente;
}
