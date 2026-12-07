// Explicações dos indicadores para o investidor iniciante. Fonte única: o "?" de cada
// indicador e, depois, a página de glossário usam estes textos.
// As faixas são referências gerais e educativas, não regras: cada segmento tem a sua realidade.

export type ChaveIndicador =
  | "cotacao"
  | "dividendo"
  | "dy_mensal"
  | "dy_12m"
  | "pvp"
  | "vp_cota"
  | "vacancia"
  | "inadimplencia"
  | "percentual_locado"
  | "imoveis"
  | "retorno_total"
  | "variacao_cota"
  | "liquidez"
  | "cotistas"
  | "patrimonio";

export interface ExplicacaoIndicador {
  termo: string;
  /** Uma ou duas frases simples. */
  oQueE: string;
  /** Como ler o número (faixa típica, cuidados). */
  comoLer?: string;
}

export const GLOSSARIO: Record<ChaveIndicador, ExplicacaoIndicador> = {
  cotacao: {
    termo: "Cotação",
    oQueE: "Preço de uma cota do fundo na bolsa, no fechamento do último pregão.",
    comoLer: "Sozinha, não diz se o fundo está caro ou barato. Compare com o valor patrimonial (P/VP) e com os dividendos (DY).",
  },
  dividendo: {
    termo: "Dividendo (rendimento)",
    oQueE: "Valor pago por cota ao investidor. A maioria dos FIIs paga todo mês.",
    comoLer: "Olhe a constância ao longo dos meses, não só o último pagamento: um valor alto isolado pode ser extraordinário.",
  },
  dy_mensal: {
    termo: "DY mensal",
    oQueE: "Último dividendo dividido pela cotação atual. Mostra quanto o último pagamento rendeu em relação ao preço da cota.",
    comoLer: "Varia muito de um mês para outro. Para comparar fundos, prefira o DY de 12 meses.",
  },
  dy_12m: {
    termo: "Dividend yield (DY) de 12 meses",
    oQueE: "Soma dos dividendos pagos nos últimos 12 meses dividida pela cotação atual.",
    comoLer:
      "Compare com fundos do mesmo segmento. Um DY muito acima dos demais costuma indicar pagamento extraordinário, queda forte da cota ou risco maior, e não uma oportunidade automática.",
  },
  pvp: {
    termo: "P/VP",
    oQueE: "Preço da cota dividido pelo valor patrimonial por cota. Compara quanto o mercado paga com quanto o fundo vale no balanço.",
    comoLer:
      "Perto de 1: preço parecido com o patrimônio. Abaixo de 1: cota com desconto, que pode ser oportunidade ou sinal de problema (vacância, dívida, imóvel ruim). Acima de 1: o mercado paga ágio.",
  },
  vp_cota: {
    termo: "Valor patrimonial por cota",
    oQueE: "Patrimônio líquido do fundo dividido pelo número de cotas, segundo o informe mensal enviado à CVM.",
    comoLer: "Tem defasagem: confira a data de referência do informe. Os imóveis são reavaliados de tempos em tempos.",
  },
  vacancia: {
    termo: "Vacância",
    oQueE: "Percentual da área dos imóveis que está vazia, sem inquilino.",
    comoLer: "Quanto menor, melhor. Vacância alta reduz a receita e pode derrubar os dividendos. Só faz sentido para fundos de imóveis (tijolo).",
  },
  inadimplencia: {
    termo: "Inadimplência",
    oQueE: "Percentual dos aluguéis ou recebíveis que não foram pagos em dia.",
    comoLer: "Quanto menor, melhor. Inadimplência que cresce mês a mês merece atenção.",
  },
  percentual_locado: {
    termo: "Percentual locado",
    oQueE: "Parte da área dos imóveis que está alugada. É o oposto da vacância.",
  },
  imoveis: {
    termo: "Quantidade de imóveis",
    oQueE: "Número de imóveis na carteira do fundo, segundo o informe mensal.",
    comoLer: "Mais imóveis e inquilinos diferentes diluem o risco de um único imóvel ficar vazio.",
  },
  retorno_total: {
    termo: "Retorno total",
    oQueE: "Ganho de quem comprou a cota há 12 meses: variação do preço somada aos dividendos recebidos no período.",
    comoLer: "Mostra o resultado completo, porque um fundo pode pagar bons dividendos e ainda assim perder valor na cota.",
  },
  variacao_cota: {
    termo: "Variação da cota",
    oQueE: "Quanto o preço da cota subiu ou caiu no período, sem contar os dividendos.",
  },
  liquidez: {
    termo: "Liquidez média diária",
    oQueE: "Valor negociado por dia na bolsa, em média, nos últimos 30 pregões.",
    comoLer: "Liquidez baixa dificulta comprar ou vender sem mexer no preço, principalmente em valores maiores.",
  },
  cotistas: {
    termo: "Número de cotistas",
    oQueE: "Quantidade de investidores que têm cotas do fundo.",
    comoLer: "Muitos cotistas costumam indicar fundo conhecido e com mais negociação. Não diz nada, sozinho, sobre a qualidade do fundo.",
  },
  patrimonio: {
    termo: "Patrimônio líquido",
    oQueE: "Valor total do fundo no balanço: imóveis, títulos e caixa, menos as dívidas.",
    comoLer: "Fundos maiores tendem a ser mais diversificados e líquidos, mas tamanho não garante bom resultado.",
  },
};

export type NivelNota = "atencao" | "info";

export interface NotaIndicador {
  nivel: NivelNota;
  texto: string;
}

/** Referências para as notas educativas (mais brandas que os alertas de dado suspeito). */
export const REFERENCIAS = {
  dy12mAlto: 15,
  pvpDesconto: 0.8,
  pvpAgio: 1.2,
  vacanciaAlta: 15,
  inadimplenciaAlta: 5,
} as const;

function n(v: number | string | null | undefined): number {
  return v == null || v === "" ? NaN : Number(v);
}

/** Nota curta quando o número foge do comum. null = nada a comentar. */
export function notaDoIndicador(chave: ChaveIndicador, valor: number | string | null | undefined): NotaIndicador | null {
  const v = n(valor);
  if (!Number.isFinite(v)) return null;

  switch (chave) {
    case "dy_12m":
      if (v > REFERENCIAS.dy12mAlto) {
        return {
          nivel: "atencao",
          texto: "DY bem acima do comum para FIIs. Verifique se houve pagamento extraordinário ou queda forte da cota antes de tirar conclusões.",
        };
      }
      return null;
    case "pvp":
      if (v <= 0) return null;
      if (v < REFERENCIAS.pvpDesconto) {
        return {
          nivel: "atencao",
          texto: "Cota negociada com desconto grande sobre o patrimônio. Entenda o motivo (vacância, dívida, qualidade dos ativos) antes de ver como oportunidade.",
        };
      }
      if (v > REFERENCIAS.pvpAgio) {
        return { nivel: "info", texto: "O mercado está pagando mais do que o valor patrimonial (ágio)." };
      }
      return null;
    case "vacancia":
      if (v > REFERENCIAS.vacanciaAlta) {
        return { nivel: "atencao", texto: "Vacância alta: uma parte relevante da área está sem inquilino." };
      }
      return null;
    case "inadimplencia":
      if (v > REFERENCIAS.inadimplenciaAlta) {
        return { nivel: "atencao", texto: "Inadimplência acima do comum: acompanhe se está subindo ou caindo." };
      }
      return null;
    default:
      return null;
  }
}
