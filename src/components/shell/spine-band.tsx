"use client";

import { usePathname } from "next/navigation";

/** A faixa da leitura some na tela "Hoje", onde a mesma frase já é o título. */
export function SpineBand({ children }: { children: React.ReactNode }) {
  return usePathname() === "/descubra" ? null : children;
}
