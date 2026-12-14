import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // O selo de desenvolvimento do Next vai para a direita: na esquerda ele cobre o botão de recolher o menu.
  devIndicators: { position: "bottom-right" },
  // As escolas do censo são lidas do disco por estado (src/lib/escola/escolas.ts):
  // o rastreamento de arquivos não as vê sozinho.
  outputFileTracingIncludes: {
    "/*": ["./src/data/escolas/*.json"],
  },
  // Hoje, Feed e Mercado viraram uma página só. Os endereços antigos continuam valendo.
  async redirects() {
    return [
      { source: "/hoje", destination: "/descubra", permanent: false },
      { source: "/feed", destination: "/descubra#noticias", permanent: false },
      { source: "/mercado", destination: "/descubra#mercado", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
