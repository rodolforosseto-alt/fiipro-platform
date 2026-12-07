"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "./AuthProvider";
import { ContaNav } from "./ContaNav";

export function MinhaContaClient() {
  const router = useRouter();
  const { user, session, sair } = useAuth();
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (user === undefined) {
    return <div className="mx-auto max-w-md px-6 py-16 text-muted">Carregando...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <p className="text-muted">Você não está logado.</p>
        <Link href="/entrar?next=/minha-conta" className="mt-6 inline-block rounded-lg bg-brand px-6 py-3 font-bold text-white">
          Entrar
        </Link>
      </div>
    );
  }

  async function excluirConta() {
    if (!session) return;
    setExcluindo(true);
    setErro(null);
    const res = await fetch("/api/conta/excluir", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (!res.ok) {
      setExcluindo(false);
      setErro(`Não foi possível excluir agora. Tente de novo ou escreva para o e-mail da política de privacidade.`);
      return;
    }
    await sair();
    router.replace("/");
  }

  const nome = (user.user_metadata?.full_name as string | undefined) ?? "";

  return (
    <div className="mx-auto max-w-xl px-6 py-10">
      <h1 className="font-display text-6xl uppercase leading-none tracking-wide text-ink">Minha conta</h1>

      <div className="mt-6">
        <ContaNav />
      </div>

      <dl className="space-y-3 rounded-2xl border border-line p-6">
        {nome && (
          <div>
            <dt className="text-sm text-muted">Nome</dt>
            <dd className="font-medium text-ink">{nome}</dd>
          </div>
        )}
        <div>
          <dt className="text-sm text-muted">E-mail</dt>
          <dd className="font-medium text-ink">{user.email}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Entrou com</dt>
          <dd className="font-medium text-ink">Google</dd>
        </div>
      </dl>

      <div className="mt-6 flex gap-4 text-sm">
        <Link href="/meus-fundos" className="text-brand hover:underline">
          Meus fundos
        </Link>
        <button type="button" onClick={sair} className="text-muted hover:text-brand">
          Sair
        </button>
      </div>

      <section className="mt-12 rounded-2xl border border-red-200 p-6">
        <h2 className="text-lg font-bold text-ink">Excluir conta</h2>
        <p className="mt-2 text-sm text-muted">
          Apaga sua conta, seus favoritos e sua carteira do FIIPro. Não dá para desfazer. Sua conta Google não é afetada.
        </p>

        {!confirmando ? (
          <button
            type="button"
            onClick={() => setConfirmando(true)}
            className="mt-4 rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            Excluir minha conta
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-red-700">Tem certeza?</span>
            <button
              type="button"
              onClick={excluirConta}
              disabled={excluindo}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {excluindo ? "Excluindo..." : "Sim, excluir"}
            </button>
            <button type="button" onClick={() => setConfirmando(false)} className="text-sm text-muted hover:text-ink">
              Cancelar
            </button>
          </div>
        )}

        {erro && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {erro}
          </p>
        )}
      </section>
    </div>
  );
}
