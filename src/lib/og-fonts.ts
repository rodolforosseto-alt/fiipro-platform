// Fontes para as imagens de compartilhamento (next/og). A fonte padrão do next/og só tem peso
// normal, então buscamos Roboto 400 e 700 no Google Fonts. Se falhar, a imagem sai com a padrão.

type OgFont = { name: string; data: ArrayBuffer; weight: 400 | 700; style: "normal" };

async function carregar(weight: 400 | 700): Promise<OgFont | null> {
  try {
    // Sem cabeçalho de navegador moderno, o Google Fonts devolve TTF, que é o formato aceito.
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Roboto:wght@${weight}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    return { name: "Roboto", data: await res.arrayBuffer(), weight, style: "normal" };
  } catch {
    return null;
  }
}

export async function fontesOg(): Promise<OgFont[]> {
  const fontes = await Promise.all([carregar(400), carregar(700)]);
  return fontes.filter((f): f is OgFont => f !== null);
}
