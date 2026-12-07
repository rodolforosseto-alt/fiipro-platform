"use client";

import Link from "next/link";
import { useState } from "react";

import { enviarContato } from "@/features/forms/actions";
import { AntiRobo } from "@/features/forms/components/AntiRobo";
import { LIMITES_FORM } from "@/lib/form-guard";

export function ContactForm() {
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    setEnviando(true);
    setErro(null);
    const resultado = await enviarContato(data);
    setEnviando(false);

    if (!resultado.ok) {
      setErro(resultado.erro);
      return;
    }

    form.reset();
    setEnviado(true);
  }

  if (enviado) {
    return (
      <div className="rounded-xl border p-8 text-center">
        <h2 className="text-2xl font-bold">Mensagem enviada!</h2>
        <p className="mt-3 text-gray-600">Entraremos em contato em breve.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="relative space-y-5">
      <AntiRobo />

      <input name="nome" placeholder="Seu nome" maxLength={LIMITES_FORM.nomeMax} className="w-full rounded-lg border p-3" />

      <input
        name="email"
        type="email"
        required
        placeholder="Seu email"
        maxLength={LIMITES_FORM.emailMax}
        className="w-full rounded-lg border p-3"
      />

      <input
        name="assunto"
        required
        placeholder="Assunto"
        maxLength={LIMITES_FORM.assuntoMax}
        className="w-full rounded-lg border p-3"
      />

      <textarea
        name="mensagem"
        required
        minLength={LIMITES_FORM.mensagemMin}
        maxLength={LIMITES_FORM.mensagemMax}
        placeholder="Digite sua mensagem"
        className="h-32 w-full rounded-lg border p-3"
      />

      {erro && (
        <p role="alert" className="text-sm text-red-700">
          {erro}
        </p>
      )}

      <p className="text-xs text-muted">
        Usamos seu nome e e-mail só para responder. Veja a{" "}
        <Link href="/privacidade" className="text-brand underline">
          política de privacidade
        </Link>
        .
      </p>

      <button disabled={enviando} className="rounded-lg bg-brand px-6 py-3 text-white disabled:opacity-60">
        {enviando ? "Enviando..." : "Enviar mensagem"}
      </button>
    </form>
  );
}
