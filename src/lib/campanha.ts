// Validação das visitas vindas de campanhas (links com utm_*, ex.: DMs do ManyChat).
// Funções puras, com testes. Não guarda nada que identifique o visitante.

export const CAMPOS_UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content"] as const;
export type CampoUtm = (typeof CAMPOS_UTM)[number];

export const LIMITES_CAMPANHA = {
  valorMax: 100,
  paginaMax: 200,
} as const;

/** Letras sem acento, números, hífen, sublinhado e ponto (o que usamos nos links). */
const VALOR_RE = /^[a-z0-9_.-]+$/;
const TICKER_RE = /^[A-Z]{4}1[1-3]$/;

export interface VisitaCampanha {
  pagina: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  fundo: string | null;
}

function valorUtm(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const limpo = v.trim().toLowerCase();
  if (!limpo || limpo.length > LIMITES_CAMPANHA.valorMax) return null;
  return VALOR_RE.test(limpo) ? limpo : null;
}

function paginaValida(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const p = v.trim();
  // Só caminho interno, sem esquema, domínio nem barra dupla.
  if (!p.startsWith("/") || p.startsWith("//") || p.length > LIMITES_CAMPANHA.paginaMax) return null;
  return /^\/[A-Za-z0-9/_.-]*$/.test(p) ? p : null;
}

function tickerValido(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim().toUpperCase();
  return TICKER_RE.test(t) ? t : null;
}

/**
 * Monta a visita a partir dos dados recebidos (corpo do POST).
 * Devolve null quando não há origem nem campanha válidas, ou a página é inválida.
 */
export function validarVisitaCampanha(dados: Record<string, unknown>): VisitaCampanha | null {
  const pagina = paginaValida(dados.pagina);
  if (!pagina) return null;

  const visita: VisitaCampanha = {
    pagina,
    utm_source: valorUtm(dados.utm_source),
    utm_medium: valorUtm(dados.utm_medium),
    utm_campaign: valorUtm(dados.utm_campaign),
    utm_content: valorUtm(dados.utm_content),
    fundo: tickerValido(dados.fundo),
  };

  if (!visita.utm_source && !visita.utm_campaign) return null;
  return visita;
}

/**
 * Lê os parâmetros do endereço (window.location.search) e devolve os dados a enviar,
 * ou null se o endereço não tem utm_source nem utm_campaign.
 */
export function lerCampanhaDaUrl(search: string, pagina: string): Record<string, string> | null {
  const params = new URLSearchParams(search);
  if (!params.get("utm_source") && !params.get("utm_campaign")) return null;

  const dados: Record<string, string> = { pagina };
  for (const campo of CAMPOS_UTM) {
    const v = params.get(campo);
    if (v) dados[campo] = v;
  }
  const fundo = params.get("fundo");
  if (fundo) dados.fundo = fundo;
  return dados;
}

/** Chave para registrar a mesma campanha só uma vez por sessão do navegador. */
export function chaveSessaoCampanha(dados: Record<string, string>): string {
  return `fiipro:campanha:${dados.utm_source ?? ""}:${dados.utm_campaign ?? ""}:${dados.pagina}`;
}

export interface LinhaCampanha {
  utm_source: string | null;
  utm_campaign: string | null;
}

export interface ResumoCampanha {
  origem: string;
  campanha: string;
  visitas: number;
}

/** Agrupa as visitas por origem e campanha, da mais visitada para a menos. */
export function resumirCampanhas(linhas: LinhaCampanha[]): ResumoCampanha[] {
  const mapa = new Map<string, ResumoCampanha>();
  for (const l of linhas) {
    const origem = l.utm_source ?? "(sem origem)";
    const campanha = l.utm_campaign ?? "(sem campanha)";
    const chave = `${origem}\u0000${campanha}`;
    const atual = mapa.get(chave);
    if (atual) atual.visitas += 1;
    else mapa.set(chave, { origem, campanha, visitas: 1 });
  }
  return [...mapa.values()].sort(
    (a, b) => b.visitas - a.visitas || a.campanha.localeCompare(b.campanha),
  );
}
