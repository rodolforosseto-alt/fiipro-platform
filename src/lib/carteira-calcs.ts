// Cálculos da carteira simples. Funções puras (testes em tests/carteira-calcs.test.ts).
// Estimativas usam o último dividendo pago e a cotação do último pregão; não são previsão.

export interface PosicaoEntrada {
  fundo_id: string;
  ticker: string;
  nome?: string | null;
  segmento?: string | null;
  quantidade: number | string;
  preco_medio: number | string;
  cotacao?: number | string | null;
  ultimo_dividendo?: number | string | null;
  dy_12m?: number | string | null;
}

export interface PosicaoCalculada {
  fundo_id: string;
  ticker: string;
  nome: string | null;
  segmento: string;
  quantidade: number;
  precoMedio: number;
  cotacao: number | null;
  investido: number;
  /** null quando o fundo não tem cotação. */
  valorAtual: number | null;
  resultado: number | null;
  resultadoPct: number | null;
  /** Quantidade × último dividendo. null sem dividendo. */
  rendaMensal: number | null;
  /** Último dividendo × 12 ÷ preço médio, em %. */
  yieldSobreCusto: number | null;
  numeroMagico: number | null;
  /** Cotas que faltam para o número mágico (0 = já atingiu). */
  faltamParaMagico: number | null;
  /** Participação no valor atual da carteira, em %. */
  peso: number | null;
}

export interface ResumoCarteira {
  posicoes: PosicaoCalculada[];
  investido: number;
  valorAtual: number;
  resultado: number;
  resultadoPct: number | null;
  rendaMensal: number;
  /** Renda mensal ÷ investido × 12, em %. */
  yieldSobreCusto: number | null;
  porSegmento: { segmento: string; valor: number; peso: number }[];
  /** Fundos sem cotação ficam fora do valor atual e do resultado. */
  semCotacao: string[];
}

function num(v: number | string | null | undefined): number {
  return v == null || v === "" ? NaN : Number(v);
}

const SEM_SEGMENTO = "Sem segmento";

export function calcularCarteira(entradas: PosicaoEntrada[]): ResumoCarteira {
  const base = entradas.map((e) => {
    const quantidade = num(e.quantidade);
    const precoMedio = num(e.preco_medio);
    const cotacaoN = num(e.cotacao);
    const dividendoN = num(e.ultimo_dividendo);
    const cotacao = Number.isFinite(cotacaoN) && cotacaoN > 0 ? cotacaoN : null;
    const dividendo = Number.isFinite(dividendoN) && dividendoN > 0 ? dividendoN : null;

    const investido = quantidade * precoMedio;
    const valorAtual = cotacao != null ? quantidade * cotacao : null;
    const resultado = valorAtual != null ? valorAtual - investido : null;
    const numeroMagico = cotacao != null && dividendo != null ? Math.ceil(cotacao / dividendo) : null;

    return {
      fundo_id: e.fundo_id,
      ticker: e.ticker,
      nome: e.nome ?? null,
      segmento: e.segmento?.trim() || SEM_SEGMENTO,
      quantidade,
      precoMedio,
      cotacao,
      investido,
      valorAtual,
      resultado,
      resultadoPct: resultado != null && investido > 0 ? (resultado / investido) * 100 : null,
      rendaMensal: dividendo != null ? quantidade * dividendo : null,
      yieldSobreCusto: dividendo != null && precoMedio > 0 ? ((dividendo * 12) / precoMedio) * 100 : null,
      numeroMagico,
      faltamParaMagico: numeroMagico != null ? Math.max(0, numeroMagico - quantidade) : null,
      peso: null as number | null,
    };
  });

  const comCotacao = base.filter((p) => p.valorAtual != null);
  const valorAtual = comCotacao.reduce((s, p) => s + (p.valorAtual ?? 0), 0);
  const investidoComCotacao = comCotacao.reduce((s, p) => s + p.investido, 0);
  const investido = base.reduce((s, p) => s + p.investido, 0);
  const resultado = valorAtual - investidoComCotacao;
  const rendaMensal = base.reduce((s, p) => s + (p.rendaMensal ?? 0), 0);

  for (const p of base) {
    p.peso = p.valorAtual != null && valorAtual > 0 ? (p.valorAtual / valorAtual) * 100 : null;
  }

  const segmentos = new Map<string, number>();
  for (const p of comCotacao) segmentos.set(p.segmento, (segmentos.get(p.segmento) ?? 0) + (p.valorAtual ?? 0));
  const porSegmento = [...segmentos.entries()]
    .map(([segmento, valor]) => ({ segmento, valor, peso: valorAtual > 0 ? (valor / valorAtual) * 100 : 0 }))
    .sort((a, b) => b.valor - a.valor);

  return {
    posicoes: base.sort((a, b) => (b.valorAtual ?? -1) - (a.valorAtual ?? -1) || a.ticker.localeCompare(b.ticker)),
    investido,
    valorAtual,
    resultado,
    resultadoPct: investidoComCotacao > 0 ? (resultado / investidoComCotacao) * 100 : null,
    rendaMensal,
    yieldSobreCusto: investido > 0 ? ((rendaMensal * 12) / investido) * 100 : null,
    porSegmento,
    semCotacao: base.filter((p) => p.valorAtual == null).map((p) => p.ticker),
  };
}

/** Converte texto digitado ("1.234,56" ou "1234.56") em número. NaN se inválido. */
export function lerNumeroBR(texto: string): number {
  const t = texto.trim().replace(/\s/g, "").replace(/^R\$/i, "");
  if (!t) return NaN;
  // Com vírgula: ponto é milhar. Sem vírgula: "1.000" ou "12.345.678" (grupos de 3) é milhar;
  // qualquer outro ponto é decimal ("98.5").
  let normal: string;
  if (t.includes(",")) normal = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) normal = t.replace(/\./g, "");
  else normal = t;
  if (!/^\d+(\.\d+)?$/.test(normal)) return NaN;
  return Number(normal);
}

export interface PosicaoValidada {
  quantidade: number;
  precoMedio: number;
}

export function validarPosicao(quantidadeTexto: string, precoTexto: string): { ok: true; dados: PosicaoValidada } | { ok: false; erro: string } {
  const quantidade = lerNumeroBR(quantidadeTexto);
  if (!Number.isInteger(quantidade) || quantidade <= 0) return { ok: false, erro: "Informe a quantidade de cotas (número inteiro maior que zero)." };
  if (quantidade > 100_000_000) return { ok: false, erro: "Quantidade grande demais." };
  const precoMedio = lerNumeroBR(precoTexto);
  if (!Number.isFinite(precoMedio) || precoMedio <= 0) return { ok: false, erro: "Informe o preço médio por cota (ex.: 98,50)." };
  if (precoMedio > 1_000_000) return { ok: false, erro: "Preço médio grande demais." };
  return { ok: true, dados: { quantidade, precoMedio: Math.round(precoMedio * 10000) / 10000 } };
}
