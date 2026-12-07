import Link from "next/link";

import { GLOSSARIO, type ChaveIndicador } from "@/lib/glossario";
import { SLUG_INDICADOR } from "@/lib/glossario-termos";

/**
 * Botão "?" que abre a explicação do indicador logo abaixo.
 * Usa <details> nativo: funciona sem JavaScript, no toque do celular e com teclado.
 */
export function InfoTip({ chave }: { chave: ChaveIndicador }) {
  const item = GLOSSARIO[chave];

  return (
    <details className="group mt-1 text-sm">
      <summary
        className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-brand hover:underline [&::-webkit-details-marker]:hidden"
        aria-label={`O que é ${item.termo}?`}
      >
        <span
          aria-hidden="true"
          className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-brand text-[10px] font-bold leading-none"
        >
          ?
        </span>
        <span className="group-open:hidden">O que é isso?</span>
        <span className="hidden group-open:inline">Fechar</span>
      </summary>

      <div className="mt-2 rounded-lg bg-surface p-3 text-ink">
        <p>{item.oQueE}</p>
        {item.comoLer && <p className="mt-2 text-muted">{item.comoLer}</p>}
        <Link href={`/glossario#${SLUG_INDICADOR[chave]}`} className="mt-2 inline-block text-xs text-brand hover:underline">
          Ver no glossário →
        </Link>
      </div>
    </details>
  );
}
