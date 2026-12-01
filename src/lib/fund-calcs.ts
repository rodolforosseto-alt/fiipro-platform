// Cálculos da página do fundo e checagens de dados suspeitos.
// Funções puras, sem dependências: usadas no servidor, no cliente e nos testes (tests/fund-calcs.test.ts).
// Datas sempre como texto AAAA-MM-DD, comparadas sem passar por fuso horário.

export interface DividendoLike {
  data_pagamento: string;
  valor: number | string;
}

export interface CotacaoLike {
  data: string;
  valor: number | string;
}

/** Variação diária acima disso (40%) é tratada como salto suspeito na série de cotações. */
export const SALTO_MAXIMO = 0.4;

/** A primeira cotação da janela precisa estar a no máximo 31 dias do início dela para medir 12 meses. */
export const FOLGA_INICIO_JANELA_DIAS = 31;

/**
 * Limites para marcar um fundo como "fora do comum". Não dizem se o dado está errado ou se o fundo
 * está mesmo em dificuldade: só que o número merece conferência e não deve aparecer nos rankings.
 */
export const LIMITES_ALERTA = {
  dy12mMax: 25,
  pvpMin: 0.3,
} as const;

function dia(iso: string): string {
  return iso.slice(0, 10);
}

function num(v: number | string): number {
  return Number(v);
}

/** Data de hoje no fuso de Brasília (AAAA-MM-DD). */
export function hojeBrasilia(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}

/** Mesma data um ano antes (29/02 vira 01/03, como em Date). */
export function umAnoAntes(iso: string): string {
  const d = new Date(`${dia(iso)}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${dia(b)}T00:00:00Z`) - Date.parse(`${dia(a)}T00:00:00Z`)) / 86_400_000);
}

/**
 * Dividendos pagos nos últimos 12 meses: data de pagamento depois de um ano atrás e até hoje.
 * Mesma regra da rota de indicadores (dy_12m), para os números da página baterem.
 */
export function dividendosPagos12m<T extends DividendoLike>(dividendos: T[], hoje: string): T[] {
  const corte = umAnoAntes(hoje);
  return dividendos.filter((d) => {
    const data = dia(d.data_pagamento);
    return data > corte && data <= hoje && Number.isFinite(num(d.valor));
  });
}

export interface ResumoDividendos {
  /** Último pagamento já realizado (eventos na mesma data somados). */
  ultimo: { data: string; valor: number } | null;
  total12m: number;
  /** Quantidade de datas de pagamento nos últimos 12 meses. */
  pagamentos12m: number;
  /** Total dividido pela quantidade de pagamentos. */
  media12m: number;
}

export function resumoDividendos(dividendos: DividendoLike[], hoje: string): ResumoDividendos {
  const pagos = dividendosPagos12m(dividendos, hoje);
  const porData = new Map<string, number>();
  for (const d of pagos) {
    const data = dia(d.data_pagamento);
    porData.set(data, (porData.get(data) ?? 0) + num(d.valor));
  }

  const total12m = [...porData.values()].reduce((s, v) => s + v, 0);
  const pagamentos12m = porData.size;

  const jaPagos = dividendos
    .filter((d) => dia(d.data_pagamento) <= hoje && Number.isFinite(num(d.valor)))
    .map((d) => dia(d.data_pagamento))
    .sort();
  const dataUltimo = jaPagos.length ? jaPagos[jaPagos.length - 1] : null;
  const ultimo =
    dataUltimo === null
      ? null
      : {
          data: dataUltimo,
          valor: dividendos
            .filter((d) => dia(d.data_pagamento) === dataUltimo)
            .reduce((s, d) => s + num(d.valor), 0),
        };

  return {
    ultimo,
    total12m,
    pagamentos12m,
    media12m: pagamentos12m > 0 ? total12m / pagamentos12m : 0,
  };
}

function ordenarCotacoes<T extends CotacaoLike>(cotacoes: T[]): T[] {
  return cotacoes
    .filter((c) => Number.isFinite(num(c.valor)) && num(c.valor) > 0)
    .sort((a, b) => (dia(a.data) < dia(b.data) ? -1 : dia(a.data) > dia(b.data) ? 1 : 0));
}

function salto(a: number, b: number): boolean {
  return Math.abs(b / a - 1) > SALTO_MAXIMO;
}

/**
 * Remove cotações isoladas fora da curva: um ponto que salta mais de 40% em relação aos dois vizinhos,
 * enquanto os vizinhos concordam entre si (ex.: R$ 70,00 no meio de uma série em torno de R$ 150).
 * Nas pontas, o ponto sai só se os dois seguintes (ou anteriores) concordam entre si.
 * Uma mudança de patamar que se mantém (grupamento, desdobramento) não é removida: veja temQuebraDePatamar.
 */
export function limparCotacoes<T extends CotacaoLike>(cotacoes: T[]): T[] {
  const s = ordenarCotacoes(cotacoes);
  if (s.length < 3) return s;
  const v = s.map((c) => num(c.valor));
  const fora = new Set<number>();

  for (let i = 0; i < s.length; i++) {
    if (i === 0) {
      if (salto(v[1], v[0]) && !salto(v[1], v[2])) fora.add(0);
    } else if (i === s.length - 1) {
      if (salto(v[i - 1], v[i]) && !salto(v[i - 2], v[i - 1])) fora.add(i);
    } else if (salto(v[i - 1], v[i]) && salto(v[i + 1], v[i]) && !salto(v[i - 1], v[i + 1])) {
      fora.add(i);
    }
  }

  return s.filter((_, i) => !fora.has(i));
}

/** Há um salto de mais de 40% entre cotações seguidas que se manteve (não é ponto isolado)? */
export function temQuebraDePatamar(cotacoesLimpas: CotacaoLike[]): boolean {
  const s = ordenarCotacoes(cotacoesLimpas);
  for (let i = 1; i < s.length; i++) {
    if (salto(num(s[i - 1].valor), num(s[i].valor))) return true;
  }
  return false;
}

export interface ResumoCotacoes {
  atual: number;
  maior: number;
  menor: number;
  /** Variação entre a primeira e a última cotação da janela; null se o histórico não cobre 12 meses. */
  variacao: number | null;
  primeiraData: string;
  ultimaData: string;
}

/** Cotações dos últimos 12 meses (até hoje), já sem os pontos isolados fora da curva. */
export function cotacoes12m<T extends CotacaoLike>(cotacoes: T[], hoje: string): T[] {
  const corte = umAnoAntes(hoje);
  return limparCotacoes(cotacoes.filter((c) => dia(c.data) >= corte && dia(c.data) <= hoje));
}

function cobreJanela(primeiraData: string, hoje: string): boolean {
  return diasEntre(umAnoAntes(hoje), primeiraData) <= FOLGA_INICIO_JANELA_DIAS;
}

export function resumoCotacoes(cotacoes: CotacaoLike[], hoje: string): ResumoCotacoes | null {
  const janela = cotacoes12m(cotacoes, hoje);
  if (janela.length === 0) return null;
  const valores = janela.map((c) => num(c.valor));
  const primeira = janela[0];
  const ultima = janela[janela.length - 1];
  const variacao =
    cobreJanela(primeira.data, hoje) && !temQuebraDePatamar(janela)
      ? (num(ultima.valor) / num(primeira.valor) - 1) * 100
      : null;
  return {
    atual: num(ultima.valor),
    maior: Math.max(...valores),
    menor: Math.min(...valores),
    variacao,
    primeiraData: dia(primeira.data),
    ultimaData: dia(ultima.data),
  };
}

export type MotivoSemRetorno = "SEM_COTACOES" | "HISTORICO_CURTO" | "QUEBRA_DE_PATAMAR";

export type RetornoTotal =
  | { ok: true; retorno: number; variacaoCotacao: number; dividendos: number; base: number; atual: number }
  | { ok: false; motivo: MotivoSemRetorno };

/**
 * Retorno total de 12 meses de quem comprou há um ano e não reinvestiu:
 * (dividendos pagos no período + cotação atual − cotação de um ano atrás) ÷ cotação de um ano atrás.
 * Não calcula quando o histórico não cobre o período ou quando houve mudança de patamar
 * (provável grupamento ou desdobramento), porque o resultado sairia errado.
 */
export function retornoTotal12m(dividendos: DividendoLike[], cotacoes: CotacaoLike[], hoje: string): RetornoTotal {
  const janela = cotacoes12m(cotacoes, hoje);
  if (janela.length < 2) return { ok: false, motivo: "SEM_COTACOES" };
  if (!cobreJanela(janela[0].data, hoje)) return { ok: false, motivo: "HISTORICO_CURTO" };
  if (temQuebraDePatamar(janela)) return { ok: false, motivo: "QUEBRA_DE_PATAMAR" };

  const base = num(janela[0].valor);
  const atual = num(janela[janela.length - 1].valor);
  const totalDividendos = dividendosPagos12m(dividendos, hoje).reduce((s, d) => s + num(d.valor), 0);
  const variacaoCotacao = (atual / base - 1) * 100;

  return {
    ok: true,
    retorno: ((totalDividendos + atual - base) / base) * 100,
    variacaoCotacao,
    dividendos: totalDividendos,
    base,
    atual,
  };
}

export interface IndicadoresLike {
  dy_12m?: number | string | null;
  pvp?: number | string | null;
}

/** Motivos para tratar os indicadores do fundo como fora do comum. Lista vazia = nada a revisar. */
export function alertasDoFundo(fundo: IndicadoresLike): string[] {
  const alertas: string[] = [];
  const dy = fundo.dy_12m == null ? NaN : Number(fundo.dy_12m);
  const pvp = fundo.pvp == null ? NaN : Number(fundo.pvp);
  if (Number.isFinite(dy) && dy > LIMITES_ALERTA.dy12mMax) {
    alertas.push(`DY de 12 meses acima de ${LIMITES_ALERTA.dy12mMax}%`);
  }
  if (Number.isFinite(pvp) && pvp > 0 && pvp < LIMITES_ALERTA.pvpMin) {
    alertas.push(`P/VP abaixo de ${LIMITES_ALERTA.pvpMin.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`);
  }
  return alertas;
}

export interface ItemComposicao {
  key: string;
  value: number;
}

export interface ComposicaoNormalizada<T extends ItemComposicao> {
  itens: T[];
  /** Soma dos percentuais como vieram do informe. */
  somaOriginal: number;
  /** true quando os percentuais foram reescalados para somar 100%. */
  ajustada: boolean;
}

/**
 * O informe mensal às vezes traz percentuais de bases diferentes (ex.: CRI 100% + caixa 2,27%).
 * Quando a soma passa de 100,5%, reescala para somar 100% e avisa.
 */
export function normalizarComposicao<T extends ItemComposicao>(itens: T[]): ComposicaoNormalizada<T> {
  const somaOriginal = itens.reduce((s, i) => s + i.value, 0);
  if (somaOriginal <= 100.5) return { itens, somaOriginal, ajustada: false };
  return {
    itens: itens.map((i) => ({ ...i, value: (i.value / somaOriginal) * 100 })),
    somaOriginal,
    ajustada: true,
  };
}
