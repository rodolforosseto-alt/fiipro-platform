"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/meus-fundos", rotulo: "Favoritos" },
  { href: "/carteira", rotulo: "Carteira" },
  { href: "/minha-conta", rotulo: "Minha conta" },
];

/** Abas da área logada. */
export function ContaNav() {
  const atual = usePathname();
  return (
    <nav aria-label="Área do usuário" className="mb-8 flex gap-1 border-b border-line">
      {ABAS.map((a) => {
        const ativa = atual === a.href;
        return (
          <Link
            key={a.href}
            href={a.href}
            aria-current={ativa ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${
              ativa ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {a.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
