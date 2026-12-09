// Agregações do resumo de usuários do admin. Funções puras (testes em tests/admin-usuarios.test.ts).

export interface UsuarioBase {
  id: string;
  email?: string | null;
  created_at: string;
  last_sign_in_at?: string | null;
}

export interface LinhaFundoUsuario {
  user_id: string;
  ticker: string;
}

export interface ResumoUsuarios {
  total: number;
  novos7d: number;
  novos30d: number;
  ativos7d: number;
  comFavoritos: number;
  comCarteira: number;
  totalFavoritos: number;
  totalPosicoes: number;
  maisFavoritados: { ticker: string; usuarios: number }[];
  maisNaCarteira: { ticker: string; usuarios: number }[];
  /** Cadastros por semana (segunda-feira de cada semana), das últimas 8 semanas, da mais antiga para a mais recente. */
  porSemana: { semana: string; cadastros: number }[];
  ultimos: { email: string; criadoEm: string; ultimoAcesso: string | null }[];
}

const DIA = 86_400_000;

/** "rodolfo@yahoo.com.br" -> "ro*****@yahoo.com.br": o admin pode aparecer em vídeo ou print. */
export function mascararEmail(email: string | null | undefined): string {
  if (!email || !email.includes("@")) return "(sem e-mail)";
  const [nome, dominio] = email.split("@");
  const visivel = nome.slice(0, Math.min(2, nome.length));
  return `${visivel}${"*".repeat(Math.max(3, nome.length - visivel.length))}@${dominio}`;
}

function ranking(linhas: LinhaFundoUsuario[], limite: number) {
  const porTicker = new Map<string, Set<string>>();
  for (const l of linhas) {
    const s = porTicker.get(l.ticker) ?? new Set<string>();
    s.add(l.user_id);
    porTicker.set(l.ticker, s);
  }
  return [...porTicker.entries()]
    .map(([ticker, s]) => ({ ticker, usuarios: s.size }))
    .sort((a, b) => b.usuarios - a.usuarios || a.ticker.localeCompare(b.ticker))
    .slice(0, limite);
}

/** Segunda-feira (UTC) da semana de uma data, em AAAA-MM-DD. */
function inicioSemana(ms: number): string {
  const d = new Date(ms);
  const diaSemana = (d.getUTCDay() + 6) % 7; // segunda = 0
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - diaSemana)).toISOString().slice(0, 10);
}

export function resumirUsuarios(
  usuarios: UsuarioBase[],
  favoritos: LinhaFundoUsuario[],
  carteira: LinhaFundoUsuario[],
  agoraMs: number,
): ResumoUsuarios {
  const desde = (dias: number) => agoraMs - dias * DIA;
  const criado = (u: UsuarioBase) => Date.parse(u.created_at);

  const semanas: string[] = [];
  for (let i = 7; i >= 0; i--) semanas.push(inicioSemana(agoraMs - i * 7 * DIA));
  const contagemSemana = new Map(semanas.map((s) => [s, 0]));
  for (const u of usuarios) {
    const s = inicioSemana(criado(u));
    if (contagemSemana.has(s)) contagemSemana.set(s, (contagemSemana.get(s) ?? 0) + 1);
  }

  return {
    total: usuarios.length,
    novos7d: usuarios.filter((u) => criado(u) >= desde(7)).length,
    novos30d: usuarios.filter((u) => criado(u) >= desde(30)).length,
    ativos7d: usuarios.filter((u) => u.last_sign_in_at && Date.parse(u.last_sign_in_at) >= desde(7)).length,
    comFavoritos: new Set(favoritos.map((f) => f.user_id)).size,
    comCarteira: new Set(carteira.map((c) => c.user_id)).size,
    totalFavoritos: favoritos.length,
    totalPosicoes: carteira.length,
    maisFavoritados: ranking(favoritos, 10),
    maisNaCarteira: ranking(carteira, 10),
    porSemana: semanas.map((semana) => ({ semana, cadastros: contagemSemana.get(semana) ?? 0 })),
    ultimos: [...usuarios]
      .sort((a, b) => criado(b) - criado(a))
      .slice(0, 10)
      .map((u) => ({ email: mascararEmail(u.email), criadoEm: u.created_at, ultimoAcesso: u.last_sign_in_at ?? null })),
  };
}
