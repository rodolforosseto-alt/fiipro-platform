// Resumo do fundo em linguagem simples, montado só com dados que já temos no banco.
// Função pura (testes em tests/resumo-fundo.test.ts). Frases sem dado são omitidas, nunca inventadas.

export interface DadosResumo {
  ticker: string;
  segmento?: string | null;
  tipo_fundo?: string | null;
  cotacao?: number | string | null;
  pvp?: number | string | null;
  imoveis_qtd?: number | string | null;
  percentual_locado?: number | string | null;
  vacancia_pct?: number | string | null;
  numero_cotistas?: number | string | null;
}

export interface DividendosResumo {
  total12m: number;
  pagamentos12m: number;
  media12m: number;
}

function n(v: number | string | null | undefined): number {
  return v == null || v === "" ? NaN : Number(v);
}

const brl = (v: number, max = 2) =>
  v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: max });
const pct = (v: number, casas = 1) =>
  `${v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
const inteiro = (v: number) => Math.round(v).toLocaleString("pt-BR");

/** Frases do resumo, na ordem em que aparecem. */
export function frasesDoResumo(f: DadosResumo, div: DividendosResumo): string[] {
  const frases: string[] = [];

  // 1. O que é o fundo
  const segmento = f.segmento?.trim();
  const imoveis = n(f.imoveis_qtd);
  const locado = Number.isFinite(n(f.percentual_locado))
    ? n(f.percentual_locado)
    : Number.isFinite(n(f.vacancia_pct))
      ? 100 - n(f.vacancia_pct)
      : NaN;

  let quem = segmento ? `${f.ticker} é um fundo do segmento ${segmento}` : `${f.ticker} é um fundo imobiliário`;
  if (Number.isFinite(imoveis) && imoveis > 0) {
    quem += `, com ${inteiro(imoveis)} ${imoveis === 1 ? "imóvel" : "imóveis"}`;
    if (Number.isFinite(locado) && locado >= 0 && locado <= 100) quem += ` e ${pct(locado)} da área alugada`;
  }
  frases.push(`${quem}.`);

  // 2. Dividendos
  const cotacao = n(f.cotacao);
  if (div.pagamentos12m > 0 && div.total12m > 0) {
    let s = `Nos últimos 12 meses, pagou R$ ${brl(div.total12m, 4)} por cota em ${div.pagamentos12m} ${
      div.pagamentos12m === 1 ? "pagamento" : "pagamentos"
    }`;
    if (div.pagamentos12m > 1) s += ` (média de R$ ${brl(div.media12m, 4)} por pagamento)`;
    if (Number.isFinite(cotacao) && cotacao > 0) {
      s += `. Sobre a cotação atual de R$ ${brl(cotacao)}, isso equivale a ${pct((div.total12m / cotacao) * 100, 2)} ao ano`;
    }
    frases.push(`${s}.`);

    if (Number.isFinite(cotacao) && cotacao > 0 && div.pagamentos12m >= 10) {
      const cotasPorMes = Math.ceil(cotacao / div.media12m);
      frases.push(
        `Com o valor médio pago, seriam necessárias cerca de ${inteiro(cotasPorMes)} cotas para que os dividendos de um mês comprem uma cota nova (o "número mágico").`,
      );
    }
  } else {
    frases.push("Não encontramos dividendos pagos nos últimos 12 meses.");
  }

  // 3. Preço x patrimônio
  const pvp = n(f.pvp);
  if (Number.isFinite(pvp) && pvp > 0) {
    const dif = Math.abs(pvp - 1) * 100;
    if (dif < 2) {
      frases.push("A cota está sendo negociada praticamente pelo valor patrimonial (P/VP perto de 1).");
    } else if (pvp < 1) {
      frases.push(`A cota está sendo negociada cerca de ${pct(dif, 0)} abaixo do valor patrimonial.`);
    } else {
      frases.push(`A cota está sendo negociada cerca de ${pct(dif, 0)} acima do valor patrimonial.`);
    }
  }

  // 4. Tamanho da base
  const cotistas = n(f.numero_cotistas);
  if (Number.isFinite(cotistas) && cotistas > 0) {
    frases.push(`Tem ${inteiro(cotistas)} cotistas.`);
  }

  return frases;
}
