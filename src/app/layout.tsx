import type { Metadata, Viewport } from "next";
import { Newsreader, Schibsted_Grotesk } from "next/font/google";

import "./globals.css";

const grotesk = Schibsted_Grotesk({ variable: "--font-grotesk", subsets: ["latin"] });
const news = Newsreader({ variable: "--font-news", subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"] });

const DESCRIPTION =
  "O que muda a matrícula da sua escola: o censo do seu município, as notícias do dia e um analista que conhece a ficha da instituição.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://atlas-educacao-steel.vercel.app"),
  title: { default: "Atlas Educação", template: "%s · Atlas Educação" },
  description: DESCRIPTION,
  applicationName: "Atlas Educação",
  openGraph: { title: "Atlas Educação", description: DESCRIPTION, locale: "pt_BR", type: "website", siteName: "Atlas Educação" },
  twitter: { card: "summary_large_image", title: "Atlas Educação", description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#0d3a32" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${grotesk.variable} ${news.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
