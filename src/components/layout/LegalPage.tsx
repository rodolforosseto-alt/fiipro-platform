import type { ReactNode } from "react";

/** Moldura simples para as páginas de texto (privacidade, termos). */
export function LegalPage({
  titulo,
  atualizadoEm,
  children,
}: {
  titulo: string;
  atualizadoEm: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="font-display text-6xl uppercase leading-none tracking-wide text-ink">{titulo}</h1>
      <p className="mt-3 text-sm text-muted">Última atualização: {atualizadoEm}</p>
      <div className="mt-8 space-y-6 leading-relaxed text-ink [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_a]:text-brand [&_a]:underline">
        {children}
      </div>
    </div>
  );
}
