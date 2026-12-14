import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Ícone para a tela inicial do celular: a marca sobre o verde do quadro. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0d3a32" }}>
        <svg width="120" height="120" viewBox="0 0 32 32" fill="none" stroke="#f3c64b" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M16 5.5 26.5 16 16 26.5 5.5 16Z" />
          <path d="M16 5.5v21M5.5 16h21" opacity="0.55" />
        </svg>
      </div>
    ),
    size,
  );
}
