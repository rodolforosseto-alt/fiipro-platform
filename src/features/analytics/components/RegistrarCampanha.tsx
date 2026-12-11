"use client";

import { useEffect } from "react";
import { chaveSessaoCampanha, lerCampanhaDaUrl } from "@/lib/campanha";

/**
 * Quando o visitante chega por um link com utm_* (ex.: DM do ManyChat), avisa o servidor.
 * Registra a mesma campanha uma vez por sessão do navegador. Fica no layout.
 */
export function RegistrarCampanha() {
  useEffect(() => {
    const dados = lerCampanhaDaUrl(window.location.search, window.location.pathname);
    if (!dados) return;

    const chave = chaveSessaoCampanha(dados);
    try {
      if (sessionStorage.getItem(chave)) return;
      sessionStorage.setItem(chave, "1");
    } catch {
      // Sem sessionStorage (modo privado em alguns navegadores): registra mesmo assim.
    }

    fetch("/api/campanha", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
      keepalive: true,
    }).catch(() => {
      // Contagem é melhor esforço: nunca atrapalha a página.
    });
  }, []);

  return null;
}
