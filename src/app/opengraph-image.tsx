import { ImageResponse } from "next/og";

export const alt = "matricula.tech: o hub de tecnologia para quem trabalha com matrículas no Brasil";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagem de compartilhamento: a marca, a promessa e o posicionamento, no verde do quadro. */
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
          <svg width="56" height="56" viewBox="0 0 32 32" fill="none">
          <path d="M6.5 22.5v-8.75a3.75 3.75 0 0 1 7.5 0v8.75m0-8.75a3.75 3.75 0 0 1 7.5 0v8.75" stroke="#eef4f1" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="25.6" cy="21.6" r="2" fill="#f3c64b" />
        </svg>
          <div style={{ display: "flex", fontWeight: 600, letterSpacing: -1 }}>
            matricula<span style={{ color: "#f3c64b" }}>.</span>tech
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 84, lineHeight: 1.04, letterSpacing: -2, maxWidth: 940 }}>O que muda a matrícula da sua escola.</div>
          <div style={{ fontSize: 30, color: "#a9c2ba", maxWidth: 900 }}>
            O hub de tecnologia para quem trabalha com matrículas no Brasil.
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#a9c2ba" }}>Dados do INEP, MEC, FNDE e IBGE</div>
      </div>
    ),
    size,
  );
}
