// Termos da página /glossario. Os indicadores reaproveitam os textos de GLOSSARIO
// (os mesmos do "O que é isso?"), para o site nunca explicar a mesma coisa de dois jeitos.
// Textos evitam regras que mudam com o tempo (impostos, composição de índices).

import { GLOSSARIO, type ChaveIndicador } from "./glossario.ts";

export type Categoria = "basico" | "tipos" | "dividendos" | "indicadores" | "eventos";

export const CATEGORIAS: { id: Categoria; titulo: string }[] = [
  { id: "basico", titulo: "O básico" },
  { id: "tipos", titulo: "Tipos de fundo" },
  { id: "dividendos", titulo: "Dividendos" },
  { id: "indicadores", titulo: "Indicadores" },
  { id: "eventos", titulo: "Negociação e eventos do fundo" },
];

export interface Termo {
  /** Âncora na página: /glossario#slug */
  slug: string;
  termo: string;
  categoria: Categoria;
  oQueE: string;
  comoLer?: string;
  /** Outros termos relacionados (slugs). */
  veja?: string[];
}

/** Slug da âncora de cada indicador (usado pelo link do "O que é isso?"). */
export const SLUG_INDICADOR: Record<ChaveIndicador, string> = {
  cotacao: "cotacao",
  dividendo: "dividendo",
  dy_mensal: "dy-mensal",
  dy_12m: "dividend-yield",
  pvp: "p-vp",
  vp_cota: "valor-patrimonial-por-cota",
  vacancia: "vacancia",
  inadimplencia: "inadimplencia",
  percentual_locado: "percentual-locado",
  imoveis: "quantidade-de-imoveis",
  retorno_total: "retorno-total",
  variacao_cota: "variacao-da-cota",
  liquidez: "liquidez",
  cotistas: "cotistas",
  patrimonio: "patrimonio-liquido",
};

const CATEGORIA_INDICADOR: Record<ChaveIndicador, Categoria> = {
  cotacao: "basico",
  dividendo: "dividendos",
  dy_mensal: "dividendos",
  dy_12m: "dividendos",
  pvp: "indicadores",
  vp_cota: "indicadores",
  vacancia: "indicadores",
  inadimplencia: "indicadores",
  percentual_locado: "indicadores",
  imoveis: "indicadores",
  retorno_total: "indicadores",
  variacao_cota: "indicadores",
  liquidez: "indicadores",
  cotistas: "indicadores",
  patrimonio: "indicadores",
};

const TERMOS_GERAIS: Termo[] = [
  // O básico
  {
    slug: "fii",
    termo: "Fundo imobiliário (FII)",
    categoria: "basico",
    oQueE:
      "Fundo que junta o dinheiro de muitos investidores para aplicar no mercado imobiliário: imóveis prontos, em construção, títulos de crédito imobiliário ou cotas de outros fundos. O resultado, como aluguéis e juros, é distribuído aos cotistas.",
    comoLer: "Na prática, é uma forma de investir em imóveis com pouco dinheiro, sem escritura nem inquilino para cuidar.",
    veja: ["cota", "dividendo", "tijolo", "papel"],
  },
  {
    slug: "cota",
    termo: "Cota",
    categoria: "basico",
    oQueE: "A menor fração de um fundo que pode ser comprada. Quem tem cotas é cotista e recebe os dividendos proporcionais à quantidade que possui.",
    veja: ["cotacao", "cotistas"],
  },
  {
    slug: "ticker",
    termo: "Ticker (código de negociação)",
    categoria: "basico",
    oQueE: "Código do fundo na bolsa: quatro letras e um número, quase sempre 11 nos FIIs (por exemplo, HGLG11).",
  },
  {
    slug: "b3",
    termo: "B3",
    categoria: "basico",
    oQueE: "A bolsa de valores do Brasil, onde as cotas dos FIIs são compradas e vendidas, por meio de uma corretora.",
  },
  {
    slug: "gestora-e-administradora",
    termo: "Gestora e administradora",
    categoria: "basico",
    oQueE:
      "A gestora escolhe os ativos do fundo (quais imóveis ou títulos comprar e vender). A administradora cuida da parte legal e operacional e representa o fundo perante a CVM.",
    comoLer: "A experiência e o histórico da gestora contam muito, principalmente em fundos de gestão ativa.",
    veja: ["gestao-ativa-e-passiva", "taxa-de-administracao"],
  },
  {
    slug: "gestao-ativa-e-passiva",
    termo: "Gestão ativa e passiva",
    categoria: "basico",
    oQueE:
      "Na gestão ativa, a gestora pode comprar e vender ativos para buscar resultado. Na passiva, o fundo mantém uma carteira definida (às vezes um único imóvel) e mexe pouco nela.",
  },
  {
    slug: "taxa-de-administracao",
    termo: "Taxa de administração e de performance",
    categoria: "basico",
    oQueE:
      "Taxas cobradas pelo fundo para pagar administradora e gestora. A de administração é cobrada sempre; a de performance só quando o fundo supera uma meta definida no regulamento.",
    comoLer: "As taxas já saem do resultado do fundo antes do dividendo, por isso não aparecem como cobrança na sua corretora.",
  },
  {
    slug: "informe-mensal",
    termo: "Informe mensal",
    categoria: "basico",
    oQueE:
      "Relatório que o fundo envia à CVM todo mês com patrimônio, número de cotistas, composição da carteira e outros dados. É a fonte de vários indicadores do FIIPro.",
    comoLer: "Chega com algumas semanas de atraso: por isso cada página mostra a data de referência do informe.",
  },

  // Tipos de fundo
  {
    slug: "tijolo",
    termo: "Fundo de tijolo",
    categoria: "tipos",
    oQueE: "Fundo dono de imóveis físicos que gera renda com aluguel: galpões logísticos, lajes corporativas, shoppings, agências, hospitais e outros.",
    comoLer: "Os pontos de atenção são vacância, inadimplência, qualidade e localização dos imóveis e prazo dos contratos.",
    veja: ["vacancia", "inadimplencia", "papel"],
  },
  {
    slug: "papel",
    termo: "Fundo de papel (recebíveis)",
    categoria: "tipos",
    oQueE: "Fundo que investe em títulos de crédito imobiliário, principalmente CRI, e ganha com os juros e a correção desses títulos.",
    comoLer: "Os dividendos costumam acompanhar a inflação ou os juros, conforme os indexadores dos títulos. O risco principal é o calote de quem pegou o crédito.",
    veja: ["cri", "tijolo"],
  },
  {
    slug: "fundo-de-fundos",
    termo: "Fundo de fundos (FoF)",
    categoria: "tipos",
    oQueE: "Fundo que compra cotas de outros FIIs. Funciona como uma carteira pronta e diversificada, escolhida pela gestora.",
  },
  {
    slug: "hibrido",
    termo: "Fundo híbrido",
    categoria: "tipos",
    oQueE: "Fundo que mistura estratégias, por exemplo imóveis e títulos de crédito ao mesmo tempo.",
  },
  {
    slug: "desenvolvimento",
    termo: "Fundo de desenvolvimento",
    categoria: "tipos",
    oQueE: "Fundo que constrói ou reforma imóveis para vender ou alugar depois. Pode passar períodos pagando pouco e depois ter resultados concentrados.",
  },
  {
    slug: "fiagro-e-fi-infra",
    termo: "Fiagro e FI-Infra",
    categoria: "tipos",
    oQueE:
      "Fundos negociados na bolsa como os FIIs, mas que investem no agronegócio (Fiagro) ou em projetos de infraestrutura (FI-Infra). Seguem regras próprias.",
  },
  {
    slug: "cri",
    termo: "CRI (Certificado de Recebíveis Imobiliários)",
    categoria: "tipos",
    oQueE: "Título de crédito ligado ao mercado imobiliário: quem compra empresta dinheiro e recebe juros, com garantias como imóveis ou aluguéis.",
    veja: ["papel"],
  },

  // Dividendos
  {
    slug: "data-com",
    termo: "Data-com",
    categoria: "dividendos",
    oQueE: "Último dia em que é preciso ter a cota, no fechamento do pregão, para ter direito ao próximo dividendo anunciado.",
    comoLer: "Comprar depois da data-com significa receber só o dividendo seguinte.",
    veja: ["data-ex", "data-de-pagamento"],
  },
  {
    slug: "data-ex",
    termo: "Data-ex",
    categoria: "dividendos",
    oQueE: "Primeiro dia útil depois da data-com. A partir dela, a cota é negociada sem o direito ao dividendo já anunciado, e o preço costuma cair perto do valor do dividendo.",
  },
  {
    slug: "data-de-pagamento",
    termo: "Data de pagamento",
    categoria: "dividendos",
    oQueE: "Dia em que o dividendo cai na conta da corretora de quem tinha a cota na data-com.",
  },
  {
    slug: "numero-magico",
    termo: "Número mágico (bola de neve)",
    categoria: "dividendos",
    oQueE: "Quantidade de cotas necessária para que os dividendos de um mês comprem uma cota nova. É a cotação dividida pelo dividendo mensal, arredondada para cima.",
    comoLer: "A partir daí, reinvestindo os dividendos, o número de cotas cresce sozinho todo mês. Simule na calculadora do FIIPro.",
    veja: ["dividendo"],
  },
  {
    slug: "amortizacao",
    termo: "Amortização",
    categoria: "dividendos",
    oQueE:
      "Devolução de parte do capital investido, por exemplo depois da venda de um imóvel. Não é rendimento: o fundo fica menor e o valor patrimonial da cota cai.",
  },

  // Negociação e eventos
  {
    slug: "emissao-de-cotas",
    termo: "Emissão de cotas e direito de preferência",
    categoria: "eventos",
    oQueE:
      "Quando o fundo cria cotas novas para captar dinheiro e comprar mais ativos. Quem já é cotista costuma ter o direito de preferência para comprar antes, na proporção das cotas que tem.",
    comoLer: "Vale olhar o preço da emissão em relação à cotação e ao valor patrimonial.",
  },
  {
    slug: "desdobramento-e-grupamento",
    termo: "Desdobramento e grupamento",
    categoria: "eventos",
    oQueE:
      "Mudança no número de cotas sem mudar o valor total do investimento. No desdobramento, cada cota vira várias e o preço cai na mesma proporção; no grupamento, várias cotas viram uma e o preço sobe.",
    comoLer: "Não muda o seu patrimônio, mas pode bagunçar gráficos e indicadores por alguns dias até as fontes de dados ajustarem.",
  },
  {
    slug: "fato-relevante",
    termo: "Fato relevante e relatório gerencial",
    categoria: "eventos",
    oQueE:
      "O fato relevante é um comunicado obrigatório sobre algo que pode afetar a cota (venda de imóvel, saída de inquilino, emissão). O relatório gerencial é o resumo mensal da gestora sobre o fundo.",
    comoLer: "São as melhores fontes para entender por que um número mudou. Ficam no site do fundo e na B3.",
  },
];

/** Todos os termos do glossário, em ordem alfabética dentro de cada categoria. */
export function termosDoGlossario(): Termo[] {
  const indicadores: Termo[] = (Object.keys(GLOSSARIO) as ChaveIndicador[]).map((chave) => ({
    slug: SLUG_INDICADOR[chave],
    termo: GLOSSARIO[chave].termo,
    categoria: CATEGORIA_INDICADOR[chave],
    oQueE: GLOSSARIO[chave].oQueE,
    comoLer: GLOSSARIO[chave].comoLer,
  }));

  return [...TERMOS_GERAIS, ...indicadores].sort((a, b) => a.termo.localeCompare(b.termo, "pt-BR"));
}
