"use client";

import { useEffect } from "react";

/** Avisa o servidor que a página do fundo foi aberta (uma vez por carregamento). */
export function RegistrarAcesso({ ticker }: { ticker: string }) {
  useEffect(() => {
    fetch("/api/acesso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker }),
      keepalive: true,
    }).catch(() => {
      // Contagem de acesso é melhor esforço: nunca atrapalha a página.
    });
  }, [ticker]);

  return null;
}
