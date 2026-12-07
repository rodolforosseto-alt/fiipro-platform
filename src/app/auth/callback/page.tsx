"use client";

// Volta do login com Google. O cliente do Supabase troca o código da URL pela sessão
// (fluxo PKCE, detectSessionInUrl) e esta página só espera a sessão para seguir em frente.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { caminhoSeguro, useAuth } from "@/features/auth/AuthProvider";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const descricaoErro = params.get("error_description");
    if (descricaoErro) {
      setErro(descricaoErro);
      return;
    }
    if (user) router.replace(caminhoSeguro(params.get("next")));
  }, [user, router]);

  // Se em 10 s a sessão não aparecer, mostra o erro em vez de girar para sempre.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setErro((atual) => atual ?? "Não foi possível concluir o login.");
    }, 10000);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="mx-auto max-w-md px-6 py-20 text-center">
      {erro && !user ? (
        <>
          <h1 className="text-2xl font-bold text-ink">Não deu certo</h1>
          <p className="mt-3 text-muted">{erro}</p>
          <Link href="/entrar" className="mt-6 inline-block rounded-lg bg-brand px-6 py-3 font-bold text-white">
            Tentar de novo
          </Link>
        </>
      ) : (
        <p className="text-muted">Entrando...</p>
      )}
    </div>
  );
}
