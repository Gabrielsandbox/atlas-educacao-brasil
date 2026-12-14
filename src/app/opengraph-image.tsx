import { ImageResponse } from "next/og";

export const alt = "Atlas Educação: o que muda a matrícula da sua escola";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagem de compartilhamento: a marca, a promessa e as fontes, no verde do quadro. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0d3a32",
          color: "#eef4f1",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34 }}>
          <svg width="52" height="52" viewBox="0 0 32 32" fill="none" stroke="#f3c64b" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
            <path d="M16 5.5 26.5 16 16 26.5 5.5 16Z" />
            <path d="M16 5.5v21M5.5 16h21" opacity="0.55" />
          </svg>
          Atlas Educação
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 84, lineHeight: 1.04, letterSpacing: -2, maxWidth: 940 }}>O que muda a matrícula da sua escola.</div>
          <div style={{ fontSize: 30, color: "#a9c2ba", maxWidth: 900 }}>
            O censo do seu município, as notícias do dia e um analista que conhece a ficha da instituição.
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#a9c2ba" }}>Dados do INEP, MEC, FNDE e IBGE</div>
      </div>
    ),
    size,
  );
}
