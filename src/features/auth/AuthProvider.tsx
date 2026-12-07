"use client";

import type { Session, User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { caminhoSeguro } from "@/lib/auth-redirect";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

interface AuthContexto {
  /** undefined = ainda carregando; null = sem login. */
  user: User | null | undefined;
  session: Session | null;
  entrarComGoogle: (voltarPara?: string) => Promise<void>;
  sair: () => Promise<void>;
}

const Contexto = createContext<AuthContexto | null>(null);

export { caminhoSeguro };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    const supabase = getSupabaseBrowser();

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
    });

    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => {
      setSession(nova);
      setUser(nova?.user ?? null);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const entrarComGoogle = useCallback(async (voltarPara?: string) => {
    const destino = caminhoSeguro(voltarPara);
    await getSupabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destino)}`,
      },
    });
  }, []);

  const sair = useCallback(async () => {
    await getSupabaseBrowser().auth.signOut();
  }, []);

  const valor = useMemo(() => ({ user, session, entrarComGoogle, sair }), [user, session, entrarComGoogle, sair]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAuth(): AuthContexto {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
