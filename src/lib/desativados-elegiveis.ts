// Prévia do admin: fundos desativados que, pela lista atual da UseBolsaAI, já passaram do
// limite de cotistas e podem ser ativados. Funções puras (testes em tests/desativados-elegiveis.test.ts).

export const MIN_COTISTAS_PADRAO = 1000;

export interface FundoDesativado {
  id: string;
  ticker: string;
  nome: string | null;
  numero_cotistas: number | string | null;
}

export interface ItemListaApi {
  ticker?: unknown;
  total_shareholders?: unknown;
}

export interface FundoElegivel {
  id: string;
  ticker: string;
  nome: string | null;
  /** Cotistas gravados no cadastro (desatualizado: as rotinas não atualizam desativados). */
  cotistasCadastro: number | null;
  /** Cotistas segundo a lista atual da API. */
  cotistasApi: number;
}

export interface ResultadoElegiveis {
  elegiveis: FundoElegivel[];
  /** Desativados que a API não lista (ex.: fundo encerrado ou sem cobertura). */
  ausentesNaApi: string[];
  /** Desativados ainda abaixo do limite ou sem informação de cotistas. */
  abaixoDoLimite: number;
}

function inteiroOuNulo(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function fundosParaAtivar(
  desativados: FundoDesativado[],
  listaApi: ItemListaApi[],
  minCotistas: number = MIN_COTISTAS_PADRAO,
): ResultadoElegiveis {
  const cotistasApi = new Map<string, number | null>();
  for (const item of listaApi) {
    if (typeof item.ticker !== "string") continue;
    cotistasApi.set(item.ticker.trim().toUpperCase(), inteiroOuNulo(item.total_shareholders));
  }

  const elegiveis: FundoElegivel[] = [];
  const ausentesNaApi: string[] = [];
  let abaixoDoLimite = 0;

  for (const f of desativados) {
    const ticker = f.ticker.trim().toUpperCase();
    if (!cotistasApi.has(ticker)) {
      ausentesNaApi.push(ticker);
      continue;
    }
    const atual = cotistasApi.get(ticker) ?? null;
    if (atual !== null && atual >= minCotistas) {
      elegiveis.push({
        id: f.id,
        ticker,
        nome: f.nome,
        cotistasCadastro: inteiroOuNulo(f.numero_cotistas),
        cotistasApi: atual,
      });
    } else {
      abaixoDoLimite += 1;
    }
  }

  elegiveis.sort((a, b) => b.cotistasApi - a.cotistasApi || a.ticker.localeCompare(b.ticker));
  ausentesNaApi.sort();
  return { elegiveis, ausentesNaApi, abaixoDoLimite };
}
