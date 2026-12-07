// Dados fixos do site, usados em metadados, sitemap, robots e páginas legais.

/** Endereço canônico (produção). Previews da Vercel também apontam para cá, de propósito. */
export const SITE_URL = "https://fiipro.com.br";

export const SITE_NAME = "FIIPro";

export const SITE_DESCRIPTION =
  "Cotações, dividendos, DY, P/VP e indicadores de mais de 260 fundos imobiliários, com rankings e calculadora de bola de neve. Por Rodolfo Rosseto.";

/** Canal para o titular dos dados (LGPD) e contato geral. */
export const CONTATO_EMAIL = "rodolforosseto@yahoo.com.br";

export const YOUTUBE_URL = "https://www.youtube.com/@RodolfoRosseto";

export const INSTAGRAM_URL = "https://www.instagram.com/rodolforosseto";

// Observação: `export const revalidate` das páginas precisa ser um número literal
// (o Next lê o valor sem executar o código), por isso fica escrito em cada arquivo (3600 = 1 h).
