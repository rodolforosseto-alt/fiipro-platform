"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/features/auth/AuthProvider";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

interface Props {
  fundoId: string;
  ticker: string;
  className?: string;
}

/** Estrela de favorito. Sem login, leva para /entrar e volta para este fundo. */
export function FavoriteButton({ fundoId, ticker, className = "" }: Props) {
  const router = useRouter();
  const { user } = useAuth();
  const [favorito, setFavorito] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Descobre se já é favorito quando o usuário está logado.
  useEffect(() => {
    if (!user) {
      setFavorito(false);
      return;
    }
    let ativo = true;
    getSupabaseBrowser()
      .from("favoritos")
      .select("fundo_id")
      .eq("fundo_id", fundoId)
      .maybeSingle()
      .then(({ data }) => {
        if (ativo) setFavorito(Boolean(data));
      });
    return () => {
      ativo = false;
    };
  }, [user, fundoId]);

  async function alternar() {
    if (user === undefined) return;
    if (!user) {
      router.push(`/entrar?next=${encodeURIComponent(`/fundos/${ticker}`)}`);
      return;
    }

    setCarregando(true);
    setErro(null);
    const supabase = getSupabaseBrowser();
    const { error } = favorito
      ? await supabase.from("favoritos").delete().eq("fundo_id", fundoId)
      : await supabase.from("favoritos").insert({ user_id: user.id, fundo_id: fundoId });
    setCarregando(false);

    if (error) {
      setErro("Não foi possível salvar. Tente de novo.");
      return;
    }
    setFavorito(!favorito);
  }

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={alternar}
        disabled={carregando}
        aria-pressed={favorito}
        className={`inline-flex items-center gap-2 rounded-lg border px-5 py-3 font-semibold transition disabled:opacity-60 ${
          favorito ? "border-brand bg-surface text-brand" : "border-line bg-white text-ink hover:border-brand"
        } ${className}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill={favorito ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
          <path strokeLinejoin="round" d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
        </svg>
        {favorito ? "Nos meus fundos" : "Favoritar"}
      </button>
      {erro && (
        <span role="alert" className="mt-1 text-xs text-red-700">
          {erro}
        </span>
      )}
    </span>
  );
}
