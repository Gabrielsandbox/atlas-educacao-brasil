import type { Metadata } from "next";
import { Newsreader, Schibsted_Grotesk } from "next/font/google";

import "./globals.css";

const grotesk = Schibsted_Grotesk({ variable: "--font-grotesk", subsets: ["latin"] });
const news = Newsreader({ variable: "--font-news", subsets: ["latin"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "Atlas Educação", template: "%s · Atlas Educação" },
  description: "O mercado de educação no Brasil: as notícias do dia e os números de matrícula, qualidade e financiamento.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${grotesk.variable} ${news.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
