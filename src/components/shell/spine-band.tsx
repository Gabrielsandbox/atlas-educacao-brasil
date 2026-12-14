"use client";

import { usePathname } from "next/navigation";

/**
 * A faixa da leitura some na Descubra, onde a mesma frase já é o título, e no
 * assistente, onde a tela é só a pergunta.
 */
export function SpineBand({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname === "/descubra" || pathname === "/assistente" ? null : children;
}
