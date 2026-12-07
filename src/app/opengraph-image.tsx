// Imagem padrão de compartilhamento do site (home e páginas fixas).
import { ImageResponse } from "next/og";

import { fontesOg } from "@/lib/og-fonts";

export const alt = "FIIPro: cotações, dividendos e indicadores de fundos imobiliários";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BRAND = "#3f6b10";
const INK = "#111310";
const MUTED = "#4f5649";

export default async function Image() {
  const fonts = await fontesOg();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#ffffff",
          color: INK,
          padding: "0 90px",
          fontFamily: "Roboto, sans-serif",
          borderTop: `16px solid ${BRAND}`,
        }}
      >
        <div style={{ display: "flex", fontSize: 150, fontWeight: 700, letterSpacing: 4, lineHeight: 1 }}>
          <span>FII</span>
          <span style={{ color: BRAND }}>PRO</span>
        </div>

        <div style={{ display: "flex", marginTop: 32, fontSize: 48, fontWeight: 700 }}>
          Fundos imobiliários sem complicação
        </div>

        <div style={{ display: "flex", marginTop: 18, fontSize: 32, color: MUTED, maxWidth: 1000 }}>
          Cotações, dividendos, DY, P/VP, rankings e calculadora bola de neve
        </div>

        <div style={{ display: "flex", marginTop: 60, fontSize: 28, color: MUTED }}>
          fiipro.com.br · por Rodolfo Rosseto
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
