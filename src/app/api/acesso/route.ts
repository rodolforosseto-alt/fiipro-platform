// Registra a visita a uma página de fundo (tabela acessos_fundos).
// Chamado pelo navegador depois que a página abre, para que a página do fundo
// possa ficar em cache sem perder a contagem de acessos.
import { getFundoByTicker } from "@/features/fundos/services/fundos.service";
import { registrarAcessoFundo } from "@/features/analytics/services/access.service";

const TICKER_RE = /^[A-Z]{4}1[1-3]$/;

export async function POST(request: Request) {
  let ticker = "";
  try {
    const body = (await request.json()) as { ticker?: unknown };
    ticker = typeof body.ticker === "string" ? body.ticker.trim().toUpperCase() : "";
  } catch {
    return new Response(null, { status: 400 });
  }

  if (!TICKER_RE.test(ticker)) {
    return new Response(null, { status: 400 });
  }

  const fundo = await getFundoByTicker(ticker);
  if (!fundo) {
    return new Response(null, { status: 404 });
  }

  await registrarAcessoFundo(fundo.id, fundo.ticker);
  return new Response(null, { status: 204 });
}
