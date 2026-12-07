import Link from "next/link";

import { CATEGORIAS, termosDoGlossario } from "@/lib/glossario-termos";
import { pageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Glossário de fundos imobiliários",
  description:
    "O que é FII, DY, P/VP, vacância, data-com, número mágico e outros termos de fundos imobiliários, explicados de forma simples.",
  path: "/glossario",
});

export default function GlossarioPage() {
  const termos = termosDoGlossario();
  const porSlug = new Map(termos.map((t) => [t.slug, t]));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: "Glossário de fundos imobiliários",
    url: `${SITE_URL}/glossario`,
    inLanguage: "pt-BR",
    hasDefinedTerm: termos.map((t) => ({
      "@type": "DefinedTerm",
      name: t.termo,
      description: t.oQueE,
      url: `${SITE_URL}/glossario#${t.slug}`,
    })),
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <h1 className="font-display text-6xl uppercase leading-none tracking-wide text-ink">Glossário</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Os termos que aparecem no FIIPro e nos vídeos do canal, explicados sem complicação. São {termos.length} termos,
        organizados por assunto.
      </p>

      <nav aria-label="Assuntos do glossário" className="mt-8 flex flex-wrap gap-2">
        {CATEGORIAS.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="rounded-lg border bg-white px-4 py-2 text-sm hover:border-brand hover:text-brand">
            {c.titulo}
          </a>
        ))}
      </nav>

      {CATEGORIAS.map((c) => {
        const daCategoria = termos.filter((t) => t.categoria === c.id);
        if (daCategoria.length === 0) return null;

        return (
          <section key={c.id} id={c.id} className="mt-14 scroll-mt-24">
            <h2 className="font-display text-4xl uppercase tracking-wide text-ink">{c.titulo}</h2>

            <dl className="mt-6 space-y-6">
              {daCategoria.map((t) => (
                <div key={t.slug} id={t.slug} className="scroll-mt-24 rounded-xl border border-line p-5 target:border-brand target:bg-surface">
                  <dt className="text-xl font-bold text-ink">
                    <a href={`#${t.slug}`} className="hover:text-brand">
                      {t.termo}
                    </a>
                  </dt>
                  <dd className="mt-2 leading-relaxed text-ink">{t.oQueE}</dd>
                  {t.comoLer && <dd className="mt-2 leading-relaxed text-muted">{t.comoLer}</dd>}
                  {t.veja && t.veja.length > 0 && (
                    <dd className="mt-3 text-sm text-muted">
                      Veja também:{" "}
                      {t.veja
                        .map((slug) => porSlug.get(slug))
                        .filter((r): r is NonNullable<typeof r> => r !== undefined)
                        .map((r, i) => (
                          <span key={r.slug}>
                            {i > 0 && ", "}
                            <a href={`#${r.slug}`} className="text-brand hover:underline">
                              {r.termo}
                            </a>
                          </span>
                        ))}
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          </section>
        );
      })}

      <div className="mt-16 rounded-2xl border border-line bg-surface p-6">
        <p className="font-semibold text-ink">Quer ver esses números na prática?</p>
        <p className="mt-1 text-muted">
          Cada fundo do FIIPro tem o botão &quot;O que é isso?&quot; ao lado dos indicadores.{" "}
          <Link href="/fundos" className="text-brand underline">
            Explore os fundos
          </Link>{" "}
          ou{" "}
          <Link href="/calculadora" className="text-brand underline">
            simule a bola de neve
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
