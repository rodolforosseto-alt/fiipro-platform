// Imagem de compartilhamento de cada fundo (WhatsApp, Instagram, X, Google Discover).
import { ImageResponse } from "next/og";

import { fontesOg } from "@/lib/og-fonts";

import { getFundoByTicker } from "@/features/fundos/services/fundos.service";
import { formatDecimal, formatDividend, formatPercent } from "@/lib/format";

export const alt = "Cotação, dividendos e indicadores do fundo imobiliário no FIIPro";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Mesmo ritmo da página: regenera no máximo a cada 1 h.
export const revalidate = 3600;

const BRAND = "#3f6b10";
const INK = "#111310";
const MUTED = "#4f5649";
const SURFACE = "#f1f3ec";

export default async function Image({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params;
  const fundo = await getFundoByTicker(ticker).catch(() => null);

  const titulo = fundo?.ticker ?? ticker.toUpperCase();
  const nome: string = fundo?.nome ?? "Fundo imobiliário";

  const stats = fundo
    ? [
        { label: "Cotação", valor: fundo.cotacao != null ? `R$ ${formatDecimal(fundo.cotacao)}` : "--" },
        { label: "Último dividendo", valor: fundo.ultimo_dividendo != null ? `R$ ${formatDividend(fundo.ultimo_dividendo)}` : "--" },
        { label: "DY 12 meses", valor: formatPercent(fundo.dy_12m) },
        { label: "P/VP", valor: formatDecimal(fundo.pvp) },
      ]
    : [];

  const fonts = await fontesOg();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#ffffff",
          color: INK,
          fontFamily: "Roboto, sans-serif",
        }}
      >
        <div style={{ display: "flex", height: 16, background: BRAND }} />

        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "56px 72px" }}>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 700, letterSpacing: 2 }}>
            <span>FII</span>
            <span style={{ color: BRAND }}>PRO</span>
          </div>

          <div style={{ display: "flex", marginTop: 36, fontSize: 132, fontWeight: 700, lineHeight: 1 }}>
            {titulo}
          </div>

          <div style={{ display: "flex", marginTop: 16, fontSize: 36, color: MUTED, maxWidth: 1050 }}>
            {nome.length > 60 ? `${nome.slice(0, 57)}...` : nome}
          </div>

          <div style={{ display: "flex", marginTop: "auto", gap: 20 }}>
            {stats.map((s) => (
              <div
                key={s.label}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  background: SURFACE,
                  borderRadius: 16,
                  padding: "20px 24px",
                }}
              >
                <span style={{ fontSize: 24, color: MUTED }}>{s.label}</span>
                <span style={{ fontSize: 40, fontWeight: 700, marginTop: 6 }}>{s.valor}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "18px 72px",
            borderTop: "2px solid #dde2d3",
            fontSize: 24,
            color: MUTED,
          }}
        >
          <span>fiipro.com.br</span>
          <span>Informativo, não é recomendação de investimento</span>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
