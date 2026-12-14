// Busca, filtro por segmento e ordenação da lista de fundos, feitos no navegador
// (a página já recebe todos os fundos ativos). Funções puras, com testes.

export interface FundoLista {
  ticker: string;
  nome?: string | null;
  segmento?: string | null;
  cotacao?: number | string | null;
  ultimo_dividendo?: number | string | null;
  dy_12m?: number | string | null;
  pvp?: number | string | null;
  numero_cotistas?: number | string | null;
  liquidez_media_diaria?: number | string | null;
  patrimonio?: number | string | null;
}

export type ChaveOrdem = "ticker" | "dy_12m" | "pvp" | "numero_cotistas" | "liquidez_media_diaria" | "cotacao" | "patrimonio";
export type Direcao = "asc" | "desc";

export const OPCOES_ORDEM: { chave: ChaveOrdem; rotulo: string; direcaoPadrao: Direcao }[] = [
  { chave: "numero_cotistas", rotulo: "Mais cotistas", direcaoPadrao: "desc" },
  { chave: "ticker", rotulo: "Ticker (A-Z)", direcaoPadrao: "asc" },
  { chave: "dy_12m", rotulo: "Maior DY 12 meses", direcaoPadrao: "desc" },
  { chave: "pvp", rotulo: "Menor P/VP", direcaoPadrao: "asc" },
  { chave: "liquidez_media_diaria", rotulo: "Maior liquidez", direcaoPadrao: "desc" },
  { chave: "patrimonio", rotulo: "Maior patrimônio", direcaoPadrao: "desc" },
  { chave: "cotacao", rotulo: "Menor cotação", direcaoPadrao: "asc" },
];

/** Minúsculas e sem acento, para a busca achar "logistica" em "Logística". */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

function num(v: number | string | null | undefined): number {
  return v == null || v === "" ? NaN : Number(v);
}

/** Segmentos presentes na lista, com a quantidade de fundos, do maior para o menor. */
export function segmentosDaLista(fundos: FundoLista[]): { segmento: string; total: number }[] {
  const contagem = new Map<string, number>();
  for (const f of fundos) {
    const s = f.segmento?.trim();
    if (s) contagem.set(s, (contagem.get(s) ?? 0) + 1);
  }
  return [...contagem.entries()]
    .map(([segmento, total]) => ({ segmento, total }))
    .sort((a, b) => b.total - a.total || a.segmento.localeCompare(b.segmento, "pt-BR"));
}

export function filtrarFundos<T extends FundoLista>(fundos: T[], termo: string, segmento: string | null): T[] {
  const t = normalizar(termo);
  return fundos.filter((f) => {
    if (segmento && f.segmento?.trim() !== segmento) return false;
    if (!t) return true;
    return normalizar(f.ticker).includes(t) || normalizar(f.nome ?? "").includes(t);
  });
}

/** Ordena sem alterar a lista original. Fundos sem o dado vão sempre para o fim. */
export function ordenarFundos<T extends FundoLista>(fundos: T[], chave: ChaveOrdem, direcao: Direcao): T[] {
  const fator = direcao === "asc" ? 1 : -1;
  return [...fundos].sort((a, b) => {
    if (chave === "ticker") return fator * a.ticker.localeCompare(b.ticker, "pt-BR");
    const va = num(a[chave]);
    const vb = num(b[chave]);
    // P/VP zero ou negativo é dado inválido: trata como ausente.
    const okA = Number.isFinite(va) && !(chave === "pvp" && va <= 0);
    const okB = Number.isFinite(vb) && !(chave === "pvp" && vb <= 0);
    if (!okA && !okB) return a.ticker.localeCompare(b.ticker, "pt-BR");
    if (!okA) return 1;
    if (!okB) return -1;
    return fator * (va - vb) || a.ticker.localeCompare(b.ticker, "pt-BR");
  });
}

/**
 * Busca da calculadora: filtra por ticker ou nome e coloca primeiro quem tem o ticker começando
 * pelo termo (ex.: "hglg" → HGLG11 antes de fundos com "hglg" no nome). Dentro de cada grupo,
 * mais cotistas primeiro (os fundos mais conhecidos aparecem antes).
 */
export function buscarParaCalculadora<T extends FundoLista>(fundos: T[], termo: string): T[] {
  const t = normalizar(termo);
  const porCotistas = ordenarFundos(filtrarFundos(fundos, termo, null), "numero_cotistas", "desc");
  if (!t) return porCotistas;
  const comecaPeloTicker = (f: T) => normalizar(f.ticker).startsWith(t);
  return [
    ...porCotistas.filter(comecaPeloTicker),
    ...porCotistas.filter((f) => !comecaPeloTicker(f)),
  ];
}
