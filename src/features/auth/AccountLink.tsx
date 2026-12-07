"use client";

import Link from "next/link";

import { useAuth } from "./AuthProvider";

/** Botão do cabeçalho: "Entrar" sem login, "Meus fundos" com login. */
export function AccountLink({ onClick, className = "" }: { onClick?: () => void; className?: string }) {
  const { user } = useAuth();

  // Enquanto carrega, mantém o espaço para o cabeçalho não pular.
  if (user === undefined) {
    return <span className={`invisible ${className}`}>Entrar</span>;
  }

  return user ? (
    <Link href="/meus-fundos" onClick={onClick} className={className}>
      Meus fundos
    </Link>
  ) : (
    <Link href="/entrar" onClick={onClick} className={className}>
      Entrar
    </Link>
  );
}
