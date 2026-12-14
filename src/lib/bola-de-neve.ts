// Projeção da "bola de neve": em quanto tempo os dividendos mensais passam a comprar ao menos uma cota por mês.
// Com `metaCotas`, a mesma projeção responde "em quanto tempo chego a N cotas" (modo meta de renda).
// Função pura, sem dependências: usada no cliente (calculadora) e nos testes (tests/bola-de-neve.test.ts).
//
// Modelo (simplificado, explicado na página):
// - cotação e dividendo por cota ficam constantes durante toda a projeção;
// - a cada mês o investidor recebe os dividendos das cotas que já tem e faz o aporte;
// - com reinvestimento, dividendos + aporte + sobra do mês anterior compram cotas inteiras; o troco fica para o mês seguinte;
// - sem reinvestimento, só o aporte (mais a sobra dele) compra cotas; os dividendos são gastos.
// - sem impostos, taxas de corretagem ou valorização.

/** Limite da projeção: 50 anos. Acima disso o resultado é tratado como "não atinge". */
export const MESES_MAXIMOS = 600;

export interface EntradaBolaDeNeve {
  cotasIniciais: number;
  aporteMensal: number;
  cotacao: number;
  dividendo: number;
  reinvestir?: boolean;
  mesesMaximos?: number;
  /** Meta em cotas. Padrão: o número mágico (cotas para o dividendo do mês comprar uma cota). */
  metaCotas?: number;
}

export interface PontoProjecao {
  mes: number;
  cotas: number;
  rendaMensal: number;
  totalAportado: number;
  dividendosRecebidos: number;
  patrimonio: number;
}

export interface ProjecaoBolaDeNeve {
  /** Cotas necessárias para que o dividendo mensal compre uma cota. */
  meta: number;
  /** Meses até atingir a meta (0 = já atingida); null se não atinge dentro do limite. */
  meses: number | null;
  /** Situação no mês em que a meta é atingida (ou no último mês simulado). */
  final: PontoProjecao;
  /** Mês 0 e um ponto por ano completo, além do mês final. */
  serie: PontoProjecao[];
}

function inteiroNaoNegativo(v: number): number {
  return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
}

function naoNegativo(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

/** Cotas necessárias para que o dividendo de um mês pague uma cota nova. 0 quando não dá para calcular. */
export function metaBolaDeNeve(cotacao: number, dividendo: number): number {
  if (!(cotacao > 0) || !(dividendo > 0)) return 0;
  // Pequena tolerância para não errar por arredondamento de ponto flutuante (ex.: 10 / 0.1).
  return Math.ceil(cotacao / dividendo - 1e-9);
}

/** Cotas necessárias para receber `renda` por mês com o dividendo informado. 0 quando não dá para calcular. */
export function cotasParaRenda(renda: number, dividendo: number): number {
  if (!(renda > 0) || !(dividendo > 0)) return 0;
  return Math.ceil(renda / dividendo - 1e-9);
}

export function projetarBolaDeNeve(entrada: EntradaBolaDeNeve): ProjecaoBolaDeNeve | null {
  const cotacao = naoNegativo(entrada.cotacao);
  const dividendo = naoNegativo(entrada.dividendo);
  const aporte = naoNegativo(entrada.aporteMensal);
  const reinvestir = entrada.reinvestir ?? true;
  const limite = entrada.mesesMaximos ?? MESES_MAXIMOS;

  if (!(cotacao > 0) || !(dividendo > 0)) return null;
  const meta = entrada.metaCotas !== undefined
    ? inteiroNaoNegativo(entrada.metaCotas)
    : metaBolaDeNeve(cotacao, dividendo);
  if (meta === 0) return null;

  let cotas = inteiroNaoNegativo(entrada.cotasIniciais);
  let caixa = 0;
  let totalAportado = 0;
  let dividendosRecebidos = 0;

  const ponto = (mes: number): PontoProjecao => ({
    mes,
    cotas,
    rendaMensal: cotas * dividendo,
    totalAportado,
    dividendosRecebidos,
    patrimonio: cotas * cotacao,
  });

  const serie: PontoProjecao[] = [ponto(0)];
  if (cotas >= meta) return { meta, meses: 0, final: serie[0], serie };

  for (let mes = 1; mes <= limite; mes++) {
    const renda = cotas * dividendo;
    dividendosRecebidos += renda;
    totalAportado += aporte;
    caixa += aporte + (reinvestir ? renda : 0);

    const compradas = Math.floor(caixa / cotacao + 1e-9);
    cotas += compradas;
    caixa = Math.max(0, caixa - compradas * cotacao);

    const atual = ponto(mes);
    if (cotas >= meta) {
      serie.push(atual);
      return { meta, meses: mes, final: atual, serie };
    }
    if (mes % 12 === 0) serie.push(atual);
  }

  const final = ponto(limite);
  if (serie[serie.length - 1].mes !== limite) serie.push(final);
  return { meta, meses: null, final, serie };
}

/** "2 anos e 3 meses", "11 meses", "1 ano". */
export function formatarPrazo(meses: number): string {
  if (meses <= 0) return "Você já chegou lá";
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  const partes: string[] = [];
  if (anos > 0) partes.push(`${anos} ${anos === 1 ? "ano" : "anos"}`);
  if (resto > 0) partes.push(`${resto} ${resto === 1 ? "mês" : "meses"}`);
  return partes.join(" e ");
}
