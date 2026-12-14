import type { Metadata, Viewport } from "next";
import { Newsreader, Schibsted_Grotesk } from "next/font/google";

import "./globals.css";

const grotesk = Schibsted_Grotesk({ variable: "--font-grotesk", subsets: ["latin"] });
const news = Newsreader({ variable: "--font-news", subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"] });

const NAME = "matricula.tech";
const DESCRIPTION =
  "O hub de tecnologia para quem trabalha com matrículas no Brasil: o censo do seu município, as notícias do dia e um analista que conhece a ficha da instituição.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://atlas-educacao-steel.vercel.app"),
  title: { default: NAME, template: `%s · ${NAME}` },
  description: DESCRIPTION,
  applicationName: NAME,
  openGraph: { title: NAME, description: DESCRIPTION, locale: "pt_BR", type: "website", siteName: NAME },
  twitter: { card: "summary_large_image", title: NAME, description: DESCRIPTION },
};

const SIDEBAR_SCRIPT = `try{if(localStorage.getItem("sidebar")==="rail")document.documentElement.dataset.sidebar="rail"}catch(e){}`;

export const viewport: Viewport = { themeColor: "#0d3a32" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // O script abaixo põe data-sidebar no <html> antes da hidratação; por isso o aviso é suprimido só neste elemento.
    <html lang="pt-BR" className={`${grotesk.variable} ${news.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-full">
        {/* Repõe o menu recolhido antes da primeira pintura, para a tela não piscar aberta. */}
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
