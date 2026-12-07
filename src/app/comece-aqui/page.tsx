import Link from "next/link";
import type { ReactNode } from "react";

import { pageMetadata } from "@/lib/seo";
import { YOUTUBE_URL } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Comece aqui: guia de fundos imobiliários para iniciantes",
  description:
    "O que são FIIs, tipos de fundo, como ler DY e P/VP sem cair em armadilhas, os principais riscos e como usar o FIIPro. Guia simples para quem está começando.",
  path: "/comece-aqui",
});

/**
 * Vídeo do canal para cada seção: coloque o ID do YouTube (o trecho depois de "v=" ou de
 * "youtu.be/"). Vazio = a seção aparece sem vídeo.
 */
const VIDEOS: Record<string, string> = {
  "o-que-e": "",
  tipos: "",
  indicadores: "",
  riscos: "",
  "usar-o-fiipro": "",
};

function G({ termo, children }: { termo: string; children: ReactNode }) {
  return (
    <Link href={`/glossario#${termo}`} className="text-brand underline decoration-dotted underline-offset-2 hover:decoration-solid">
      {children}
    </Link>
  );
}

function Video({ id, titulo }: { id: string; titulo: string }) {
  if (!id) return null;
  return (
    <div className="mt-6 aspect-video overflow-hidden rounded-xl border border-line">
      <iframe
        className="h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${id}`}
        title={titulo}
        loading="lazy"
        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}

const SECOES: { id: string; titulo: string; conteudo: ReactNode }[] = [
  {
    id: "o-que-e",
    titulo: "O que é um fundo imobiliário",
    conteudo: (
      <>
        <p>
          Um <G termo="fii">fundo imobiliário (FII)</G> junta o dinheiro de milhares de investidores para aplicar no
          mercado imobiliário: galpões, shoppings, escritórios, títulos de crédito imobiliário. Em vez de comprar um
          imóvel inteiro, você compra <G termo="cota">cotas</G> do fundo na <G termo="b3">bolsa</G>, pela corretora, com
          o mesmo processo de comprar uma ação.
        </p>
        <p>
          O que o fundo recebe (aluguéis, juros) é distribuído aos cotistas como <G termo="dividendo">dividendos</G>, e a
          maioria dos FIIs paga todo mês. Para receber, é preciso ter a cota na <G termo="data-com">data-com</G>; o
          dinheiro cai na corretora na <G termo="data-de-pagamento">data de pagamento</G>.
        </p>
        <p>
          A cota também tem preço, a <G termo="cotacao">cotação</G>, que sobe e desce todo dia. Por isso o resultado de
          quem investe em FII vem de duas partes: os dividendos e a variação da cota. Juntas, formam o{" "}
          <G termo="retorno-total">retorno total</G>.
        </p>
      </>
    ),
  },
  {
    id: "tipos",
    titulo: "Tijolo, papel e fundo de fundos",
    conteudo: (
      <>
        <p>Os fundos se dividem pelo que têm na carteira, e cada tipo tem riscos diferentes:</p>
        <ul>
          <li>
            <strong><G termo="tijolo">Tijolo</G>:</strong> donos de imóveis que vivem de aluguel (logística, lajes
            corporativas, shoppings, renda urbana). Os números que importam são{" "}
            <G termo="vacancia">vacância</G>, <G termo="inadimplencia">inadimplência</G> e a qualidade dos imóveis.
          </li>
          <li>
            <strong><G termo="papel">Papel</G>:</strong> investem em títulos de crédito, principalmente{" "}
            <G termo="cri">CRI</G>, e ganham com juros. O dividendo costuma acompanhar a inflação ou os juros, e o risco
            principal é o calote de quem pegou o crédito.
          </li>
          <li>
            <strong><G termo="fundo-de-fundos">Fundo de fundos</G>:</strong> compram cotas de outros FIIs, como uma
            carteira pronta escolhida pela gestora.
          </li>
          <li>
            Também existem fundos <G termo="hibrido">híbridos</G> e de{" "}
            <G termo="desenvolvimento">desenvolvimento</G>, que constroem imóveis.
          </li>
        </ul>
        <p>
          Na página de cada fundo do FIIPro, o segmento aparece no topo e no bloco &quot;Em resumo&quot;. Na{" "}
          <Link href="/fundos" className="text-brand underline">
            lista de fundos
          </Link>
          , dá para filtrar por segmento.
        </p>
      </>
    ),
  },
  {
    id: "indicadores",
    titulo: "Como ler DY e P/VP sem cair em armadilhas",
    conteudo: (
      <>
        <p>
          <strong>
            <G termo="dividend-yield">Dividend yield (DY)</G>
          </strong>{" "}
          é quanto o fundo pagou em dividendos nos últimos 12 meses, comparado com o preço da cota. É útil para comparar
          fundos, mas tem duas armadilhas comuns:
        </p>
        <ul>
          <li>
            <strong>DY alto demais nem sempre é bom.</strong> Ele pode subir porque a cota despencou (o mercado está
            desconfiado de algo) ou por um pagamento extraordinário que não vai se repetir. Compare com fundos do mesmo
            segmento e olhe o histórico de dividendos mês a mês.
          </li>
          <li>
            <strong>Um mês não é tendência.</strong> Prefira o DY de 12 meses ao{" "}
            <G termo="dy-mensal">DY mensal</G>.
          </li>
        </ul>
        <p>
          <strong>
            <G termo="p-vp">P/VP</G>
          </strong>{" "}
          compara o preço da cota com o <G termo="valor-patrimonial-por-cota">valor patrimonial</G> dela. Abaixo de 1, a
          cota está com desconto; acima de 1, com ágio. Desconto pode ser oportunidade, mas também pode ser o mercado
          precificando um problema (vacância, dívida, imóvel ruim). O P/VP é o começo da investigação, não a conclusão.
        </p>
        <p>
          No FIIPro, cada indicador tem o botão &quot;O que é isso?&quot;, e números fora do comum aparecem com um aviso em
          amarelo.
        </p>
      </>
    ),
  },
  {
    id: "riscos",
    titulo: "Os riscos que todo iniciante precisa conhecer",
    conteudo: (
      <>
        <p>FII não é renda fixa: o dividendo não é garantido e a cota pode cair. Os principais riscos:</p>
        <ul>
          <li>
            <strong>Vacância e inadimplência:</strong> imóvel vazio ou inquilino que não paga reduzem a receita e, com
            ela, os dividendos.
          </li>
          <li>
            <strong>Concentração:</strong> fundo com um único imóvel ou um único inquilino depende muito dele. Veja a{" "}
            <G termo="quantidade-de-imoveis">quantidade de imóveis</G> e a composição da carteira.
          </li>
          <li>
            <strong>Crédito:</strong> nos fundos de papel, o risco é quem deve não pagar os títulos.
          </li>
          <li>
            <strong>Juros:</strong> quando os juros da economia sobem, investimentos de renda fixa ficam mais atrativos e
            as cotas dos FIIs costumam sofrer.
          </li>
          <li>
            <strong><G termo="liquidez">Liquidez</G>:</strong> em fundos pouco negociados, pode ser difícil vender sem
            aceitar um preço pior.
          </li>
          <li>
            <strong>Eventos do fundo:</strong> <G termo="emissao-de-cotas">emissões de cotas</G>,{" "}
            <G termo="amortizacao">amortizações</G> e <G termo="fato-relevante">fatos relevantes</G> mudam o fundo. Vale
            ler o relatório gerencial de vez em quando.
          </li>
        </ul>
        <p>
          Diversificar entre fundos e segmentos diferentes reduz o impacto de um problema em um fundo só.
        </p>
      </>
    ),
  },
  {
    id: "usar-o-fiipro",
    titulo: "Como usar o FIIPro",
    conteudo: (
      <>
        <ul>
          <li>
            <strong>
              <Link href="/fundos" className="text-brand underline">
                Fundos
              </Link>
              :
            </strong>{" "}
            busque pelo ticker ou nome, filtre por segmento e ordene por DY, P/VP, cotistas ou liquidez. Use o modo
            tabela para comparar vários de uma vez.
          </li>
          <li>
            <strong>Página do fundo:</strong> comece pelo bloco &quot;Em resumo&quot;, que explica o fundo em poucas
            frases, e depois veja os dividendos mês a mês, a cotação e a composição da carteira.
          </li>
          <li>
            <strong>
              <Link href="/rankings" className="text-brand underline">
                Rankings
              </Link>
              :
            </strong>{" "}
            listas por DY, P/VP, patrimônio e liquidez. Fundos com números suspeitos ficam de fora.
          </li>
          <li>
            <strong>
              <Link href="/calculadora" className="text-brand underline">
                Calculadora
              </Link>
              :
            </strong>{" "}
            descubra o <G termo="numero-magico">número mágico</G> de um fundo e simule quanto tempo leva para os
            dividendos virarem uma bola de neve com aportes mensais.
          </li>
          <li>
            <strong>
              <Link href="/glossario" className="text-brand underline">
                Glossário
              </Link>
              :
            </strong>{" "}
            todos os termos explicados de forma simples.
          </li>
        </ul>
      </>
    ),
  },
];

export default function ComeceAquiPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand">Guia para iniciantes</p>
      <h1 className="mt-2 font-display text-6xl uppercase leading-none tracking-wide text-ink">Comece aqui</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Nunca investiu em fundos imobiliários? Em cinco partes curtas, você entende o que são, como pagam, como ler os
        principais números e quais riscos observar. Os termos sublinhados levam ao glossário.
      </p>

      <nav aria-label="Partes do guia" className="mt-8 rounded-2xl border border-line bg-surface p-5">
        <ol className="space-y-2">
          {SECOES.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-ink hover:text-brand">
                <span className="mr-2 font-bold text-brand">{i + 1}.</span>
                {s.titulo}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {SECOES.map((s, i) => (
        <section key={s.id} id={s.id} className="mt-14 scroll-mt-24">
          <h2 className="font-display text-4xl uppercase leading-tight tracking-wide text-ink">
            <span className="text-brand">{i + 1}.</span> {s.titulo}
          </h2>
          <div className="mt-4 space-y-4 text-lg leading-relaxed text-ink [&_li]:ml-6 [&_li]:list-disc [&_ul]:space-y-2">
            {s.conteudo}
          </div>
          <Video id={VIDEOS[s.id] ?? ""} titulo={s.titulo} />
        </section>
      ))}

      <div className="mt-16 rounded-2xl border border-line bg-surface p-6">
        <p className="font-semibold text-ink">Próximo passo</p>
        <p className="mt-1 text-muted">
          Escolha um fundo conhecido, como os mais populares da{" "}
          <Link href="/fundos" className="text-brand underline">
            lista de fundos
          </Link>
          , e leia a página dele com este guia ao lado. Para aprofundar, acompanhe o{" "}
          <a href={YOUTUBE_URL} className="text-brand underline" target="_blank" rel="noopener noreferrer">
            canal no YouTube
          </a>
          .
        </p>
        <p className="mt-4 text-xs text-muted">
          Conteúdo educativo. Não é recomendação de investimento.
        </p>
      </div>
    </div>
  );
}
