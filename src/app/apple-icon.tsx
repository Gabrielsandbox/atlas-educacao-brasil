import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Ícone para a tela inicial do celular: a marca sobre o fundo escuro do app. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#15171b" }}>
        <svg width="124" height="124" viewBox="0 0 32 32" fill="none">
          <path d="M6.5 22.5v-8.75a3.75 3.75 0 0 1 7.5 0v8.75m0-8.75a3.75 3.75 0 0 1 7.5 0v8.75" stroke="#dbdee3" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="25.6" cy="21.6" r="2" fill="#63bcc6" />
        </svg>
      </div>
    ),
    size,
  );
}
