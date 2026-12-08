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
  /** Data da primeira compra (AAAA-MM-DD), opcional. */
  data_compra?: string | null;
}

export interface DividendoHistorico {
  fundo_id: string;
  data_corte: string | null;
  data_pagamento: string;
  valor: number | string;
}

export interface DividendosRecebidos {
  total: number;
  pagamentos: number;
  /** true quando a compra é anterior ao histórico de dividendos que o FIIPro tem do fundo. */
  historicoParcial: boolean;
  /** Data-com (ou pagamento) mais antiga que o FIIPro tem do fundo. */
  inicioHistorico: string | null;
}

/** Folga para considerar que o histórico cobre a data da compra (fundos pagam todo mês). */
const FOLGA_HISTORICO_DIAS = 45;

function diasEntre(a: string, b: string): number {
  return (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;
}

/**
 * Dividendos recebidos desde a compra: pagamentos já feitos (data de pagamento até hoje) cuja
 * data-com é igual ou posterior à data da compra (quem compra na data-com recebe). Sem data-com,
 * usa a data de pagamento. Multiplica pela quantidade atual (aproximação: não sabe de compras
 * e vendas no meio do caminho). `historicoTodo` = todos os dividendos do fundo que o FIIPro tem.
 */
export function dividendosRecebidos(
  historicoTodo: DividendoHistorico[],
  dataCompra: string,
  hoje: string,
  quantidade: number,
): DividendosRecebidos {
  let total = 0;
  let pagamentos = 0;
  let maisAntigo: string | null = null;

  for (const d of historicoTodo) {
    if (d.data_pagamento >= "9999-01-01") continue;
    const referencia = d.data_corte ?? d.data_pagamento;
    if (!maisAntigo || referencia < maisAntigo) maisAntigo = referencia;
    if (d.data_pagamento > hoje) continue;
    if (referencia < dataCompra) continue;
    total += Number(d.valor) * quantidade;
    pagamentos += 1;
  }

  const historicoParcial = maisAntigo == null ? true : diasEntre(dataCompra, maisAntigo) > FOLGA_HISTORICO_DIAS;
  return { total, pagamentos, historicoParcial, inicioHistorico: maisAntigo };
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
  dataCompra: string | null;
  /** null sem data de compra. */
  recebidos: DividendosRecebidos | null;
  /** Resultado da cota + dividendos recebidos. null sem data de compra ou sem cotação. */
  resultadoComDividendos: number | null;
  resultadoComDividendosPct: number | null;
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
  /** Soma dos dividendos recebidos (só posições com data de compra). */
  dividendosRecebidos: number;
  /** Resultado + dividendos, só das posições com data de compra e cotação. null se nenhuma. */
  resultadoComDividendos: number | null;
  resultadoComDividendosPct: number | null;
  /** Tickers sem data de compra (fora do rendimento com dividendos). */
  semDataCompra: string[];
  /** Fundos com compra anterior ao histórico de dividendos do FIIPro, e desde quando há histórico. */
  historicoParcial: { ticker: string; desde: string | null }[];
}

function num(v: number | string | null | undefined): number {
  return v == null || v === "" ? NaN : Number(v);
}

const SEM_SEGMENTO = "Sem segmento";

export function calcularCarteira(
  entradas: PosicaoEntrada[],
  historico: DividendoHistorico[] = [],
  hoje = "",
): ResumoCarteira {
  const historicoPorFundo = new Map<string, DividendoHistorico[]>();
  for (const d of historico) {
    const lista = historicoPorFundo.get(d.fundo_id) ?? [];
    lista.push(d);
    historicoPorFundo.set(d.fundo_id, lista);
  }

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
    const dataCompra = e.data_compra || null;
    const recebidos =
      dataCompra && hoje ? dividendosRecebidos(historicoPorFundo.get(e.fundo_id) ?? [], dataCompra, hoje, quantidade) : null;
    const resultadoComDividendos = recebidos && resultado != null ? resultado + recebidos.total : null;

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
      dataCompra,
      recebidos,
      resultadoComDividendos,
      resultadoComDividendosPct:
        resultadoComDividendos != null && investido > 0 ? (resultadoComDividendos / investido) * 100 : null,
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

  const comDividendos = base.filter((p) => p.resultadoComDividendos != null);
  const investidoComDividendos = comDividendos.reduce((s, p) => s + p.investido, 0);
  const resultadoComDividendos = comDividendos.length
    ? comDividendos.reduce((s, p) => s + (p.resultadoComDividendos ?? 0), 0)
    : null;

  return {
    dividendosRecebidos: base.reduce((s, p) => s + (p.recebidos?.total ?? 0), 0),
    resultadoComDividendos,
    resultadoComDividendosPct:
      resultadoComDividendos != null && investidoComDividendos > 0 ? (resultadoComDividendos / investidoComDividendos) * 100 : null,
    semDataCompra: base.filter((p) => !p.dataCompra).map((p) => p.ticker),
    historicoParcial: base
      .filter((p) => p.recebidos?.historicoParcial)
      .map((p) => ({ ticker: p.ticker, desde: p.recebidos?.inicioHistorico ?? null })),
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
  dataCompra: string | null;
}

export function validarPosicao(quantidadeTexto: string, precoTexto: string, dataTexto = "", hoje = ""): { ok: true; dados: PosicaoValidada } | { ok: false; erro: string } {
  const quantidade = lerNumeroBR(quantidadeTexto);
  if (!Number.isInteger(quantidade) || quantidade <= 0) return { ok: false, erro: "Informe a quantidade de cotas (número inteiro maior que zero)." };
  if (quantidade > 100_000_000) return { ok: false, erro: "Quantidade grande demais." };
  const precoMedio = lerNumeroBR(precoTexto);
  if (!Number.isFinite(precoMedio) || precoMedio <= 0) return { ok: false, erro: "Informe o preço médio por cota (ex.: 98,50)." };
  if (precoMedio > 1_000_000) return { ok: false, erro: "Preço médio grande demais." };
  const data = dataTexto.trim();
  if (data) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(`${data}T00:00:00Z`))) {
      return { ok: false, erro: "Data da compra inválida." };
    }
    if (data < "1990-01-01") return { ok: false, erro: "Data da compra muito antiga." };
    if (hoje && data > hoje) return { ok: false, erro: "A data da compra não pode ser no futuro." };
  }
  return { ok: true, dados: { quantidade, precoMedio: Math.round(precoMedio * 10000) / 10000, dataCompra: data || null } };
}
