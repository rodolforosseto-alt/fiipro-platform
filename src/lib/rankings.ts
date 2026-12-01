// Rankings de fundos: definição de cada ranking e ordenação. Funções puras, testadas em tests/rankings.test.ts.
// Import relativo com extensão .ts para os testes rodarem direto no Node.
import { alertasDoFundo } from "./fund-calcs.ts";

export type RankingId = "dy" | "pvp" | "patrimonio" | "liquidez";

export type FormatoRanking = "percent" | "decimal" | "money";

export interface FundoRanking {
  ticker: string;
  nome: string;
  segmento?: string | null;
  numero_cotistas?: number | null;
  dy_12m?: number | string | null;
  pvp?: number | string | null;
  patrimonio?: number | string | null;
  liquidez_media_diaria?: number | string | null;
}

export interface DefinicaoRanking {
  id: RankingId;
  titulo: string;
  /** Texto curto sob o título, em linguagem de iniciante. */
  dica: string;
  /** Explicação para a página do ranking completo. */
  explicacao: string;
  coluna: string;
  formato: FormatoRanking;
  ordem: "maior" | "menor";
  valor: (f: FundoRanking) => number | null;
  /** Na home, deixa de fora fundos com indicadores fora do comum (ver alertasDoFundo). */
  excluiForaDoComumNaHome: boolean;
}

function numero(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export const RANKINGS: DefinicaoRanking[] = [
  {
    id: "dy",
    titulo: "Maiores DY (12 meses)",
    dica: "Só dividendos já pagos",
    explicacao:
      "Dividend yield de 12 meses: soma dos dividendos pagos no último ano dividida pela cotação atual. DY muito alto costuma indicar risco ou evento pontual, não oportunidade.",
    coluna: "DY 12m",
    formato: "percent",
    ordem: "maior",
    valor: (f) => numero(f.dy_12m),
    excluiForaDoComumNaHome: true,
  },
  {
    id: "pvp",
    titulo: "Menores P/VP",
    dica: "Preço sobre valor patrimonial",
    explicacao:
      "P/VP compara a cotação com o valor patrimonial da cota. Abaixo de 1, a cota custa menos que o patrimônio; muito abaixo pode indicar desconfiança do mercado.",
    coluna: "P/VP",
    formato: "decimal",
    ordem: "menor",
    valor: (f) => {
      const v = numero(f.pvp);
      return v !== null && v > 0 ? v : null;
    },
    excluiForaDoComumNaHome: true,
  },
  {
    id: "patrimonio",
    titulo: "Maiores patrimônios",
    dica: "Valor patrimonial do fundo",
    explicacao:
      "Patrimônio líquido do fundo, segundo o último informe mensal à CVM. Fundos maiores tendem a ter carteira mais diversificada.",
    coluna: "Patrimônio",
    formato: "money",
    ordem: "maior",
    valor: (f) => numero(f.patrimonio),
    excluiForaDoComumNaHome: false,
  },
  {
    id: "liquidez",
    titulo: "Maior liquidez",
    dica: "Média negociada por pregão, 30 dias",
    explicacao:
      "Valor médio negociado por pregão nos últimos 30 dias. Quanto maior, mais fácil comprar e vender cotas sem mexer no preço.",
    coluna: "Liquidez diária",
    formato: "money",
    ordem: "maior",
    valor: (f) => {
      const v = numero(f.liquidez_media_diaria);
      return v !== null && v > 0 ? v : null;
    },
    excluiForaDoComumNaHome: false,
  },
];

/** Na home, os rankings de DY e P/VP só consideram fundos com pelo menos este número de cotistas. */
export const MIN_COTISTAS_HOME = 10000;

export const TOP_HOME = 5;

export function definicaoRanking(id: string | null | undefined): DefinicaoRanking {
  return RANKINGS.find((r) => r.id === id) ?? RANKINGS[0];
}

export interface LinhaRanking<T extends FundoRanking> {
  posicao: number;
  fundo: T;
  valor: number;
  alertas: string[];
}

/** Ranking completo: todos os fundos com o indicador preenchido, com os alertas de cada um. */
export function ordenarRanking<T extends FundoRanking>(fundos: T[], def: DefinicaoRanking): LinhaRanking<T>[] {
  return fundos
    .map((fundo) => ({ fundo, valor: def.valor(fundo), alertas: alertasDoFundo(fundo) }))
    .filter((l): l is { fundo: T; valor: number; alertas: string[] } => l.valor !== null)
    .sort((a, b) => (def.ordem === "maior" ? b.valor - a.valor : a.valor - b.valor) || a.fundo.ticker.localeCompare(b.fundo.ticker))
    .map((l, i) => ({ ...l, posicao: i + 1 }));
}

/** Top da home: aplica o corte de cotistas e tira os fora do comum nos rankings que pedem isso. */
export function topHome<T extends FundoRanking>(fundos: T[], def: DefinicaoRanking, top = TOP_HOME): LinhaRanking<T>[] {
  const elegiveis = def.excluiForaDoComumNaHome
    ? fundos.filter((f) => (f.numero_cotistas ?? 0) >= MIN_COTISTAS_HOME && alertasDoFundo(f).length === 0)
    : fundos;
  return ordenarRanking(elegiveis, def).slice(0, top);
}
