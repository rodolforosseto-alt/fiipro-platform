// Validação e limites dos formulários públicos (contato e sugestão). Funções puras, com testes.

export const LIMITES_FORM = {
  nomeMax: 100,
  emailMax: 200,
  assuntoMax: 150,
  mensagemMin: 5,
  mensagemMax: 3000,
  /** Envio mais rápido que isso depois de abrir a página é tratado como robô. */
  tempoMinimoMs: 3000,
  /** Envios do mesmo e-mail na mesma tabela dentro da janela. */
  porEmailNaJanela: 3,
  /** Envios totais na mesma tabela dentro da janela (trava contra enxurrada de spam). */
  totalNaJanela: 50,
  janelaMs: 60 * 60 * 1000,
} as const;

export const TIPOS_FEEDBACK = ["Sugestão de melhoria", "Erro encontrado", "Dúvida", "Outro"] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type Resultado<T> = { ok: true; dados: T } | { ok: false; erro: string };

export interface CamposAntiRobo {
  /** Campo escondido: pessoas não preenchem, robôs costumam preencher. */
  site?: unknown;
  /** Momento (ms) em que o formulário apareceu na tela. */
  inicio?: unknown;
}

function texto(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** true quando parece robô (campo escondido preenchido ou envio rápido demais). */
export function pareceRobo(campos: CamposAntiRobo, agora: number): boolean {
  if (texto(campos.site) !== "") return true;
  const inicio = Number(campos.inicio);
  if (!Number.isFinite(inicio) || inicio <= 0) return true;
  return agora - inicio < LIMITES_FORM.tempoMinimoMs;
}

function validarComuns(nomeBruto: unknown, emailBruto: unknown, emailObrigatorio: boolean, mensagemBruta: unknown) {
  const nome = texto(nomeBruto);
  const email = texto(emailBruto).toLowerCase();
  const mensagem = texto(mensagemBruta);

  if (nome.length > LIMITES_FORM.nomeMax) return { erro: `O nome pode ter até ${LIMITES_FORM.nomeMax} caracteres.` };
  if (emailObrigatorio && !email) return { erro: "Informe seu e-mail para podermos responder." };
  if (email && (email.length > LIMITES_FORM.emailMax || !EMAIL_RE.test(email))) return { erro: "E-mail inválido." };
  if (mensagem.length < LIMITES_FORM.mensagemMin) return { erro: "Escreva uma mensagem um pouco maior." };
  if (mensagem.length > LIMITES_FORM.mensagemMax) {
    return { erro: `A mensagem pode ter até ${LIMITES_FORM.mensagemMax.toLocaleString("pt-BR")} caracteres.` };
  }
  return { nome, email, mensagem };
}

export interface ContatoValidado {
  nome: string | null;
  email: string;
  assunto: string;
  mensagem: string;
}

export function validarContato(entrada: Record<string, unknown>): Resultado<ContatoValidado> {
  const comuns = validarComuns(entrada.nome, entrada.email, true, entrada.mensagem);
  if ("erro" in comuns) return { ok: false, erro: comuns.erro! };

  const assunto = texto(entrada.assunto);
  if (!assunto) return { ok: false, erro: "Informe o assunto." };
  if (assunto.length > LIMITES_FORM.assuntoMax) {
    return { ok: false, erro: `O assunto pode ter até ${LIMITES_FORM.assuntoMax} caracteres.` };
  }

  return { ok: true, dados: { nome: comuns.nome || null, email: comuns.email, assunto, mensagem: comuns.mensagem } };
}

export interface FeedbackValidado {
  nome: string | null;
  email: string | null;
  tipo: string;
  mensagem: string;
}

export function validarFeedback(entrada: Record<string, unknown>): Resultado<FeedbackValidado> {
  const comuns = validarComuns(entrada.nome, entrada.email, false, entrada.mensagem);
  if ("erro" in comuns) return { ok: false, erro: comuns.erro! };

  const tipo = texto(entrada.tipo);
  if (!(TIPOS_FEEDBACK as readonly string[]).includes(tipo)) return { ok: false, erro: "Escolha o tipo da sugestão." };

  return {
    ok: true,
    dados: { nome: comuns.nome || null, email: comuns.email || null, tipo, mensagem: comuns.mensagem },
  };
}
