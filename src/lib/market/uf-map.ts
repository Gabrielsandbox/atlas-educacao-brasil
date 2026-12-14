// Os números de cada estado para o mapa do Brasil e as faixas de cor.
// Puro: recebe os totais por UF já somados e não lê arquivo nem banco.

import type { UfTotal } from "@/lib/escola/territorio";

export type UfRow = {
  uf: string;
  nome: string;
  /** Matrículas da educação básica, Censo Escolar 2025. */
  mat: number;
  inf: number;
  fund: number;
  med: number;
  prof: number;
  pub: number;
  priv: number;
  integral: number;
  /** Percentual da matrícula que está na rede privada. */
  privShare: number;
  /** Percentual da matrícula em tempo integral. */
  integralShare: number;
  /** População por faixa de idade, Censo Demográfico 2022. */
  p04: number;
  p514: number;
  p1517: number;
};

export type MetricId = "mat" | "privShare" | "integralShare";

export const MAP_METRICS: { id: MetricId; label: string; legend: string; percent: boolean }[] = [
  { id: "mat", label: "Matrículas", legend: "Matrículas na educação básica", percent: false },
  { id: "privShare", label: "Rede privada", legend: "Parte da matrícula na rede privada", percent: true },
  { id: "integralShare", label: "Tempo integral", legend: "Parte da matrícula em tempo integral", percent: true },
];

const share = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

export function ufRows(totals: UfTotal[], names: Record<string, string>): UfRow[] {
  return totals
    .map((row) => ({
      uf: row.uf,
      nome: names[row.uf] ?? row.uf,
      mat: row.mat,
      inf: row.inf,
      fund: row.fund,
      med: row.med,
      prof: row.prof,
      pub: row.pub,
      priv: row.priv,
      integral: row.integral,
      privShare: share(row.priv, row.mat),
      integralShare: share(row.integral, row.mat),
      p04: row.p04,
      p514: row.p514,
      p1517: row.p1517,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Quantas faixas de cor o mapa usa. */
export const CLASSES = 5;

/**
 * Limites superiores das faixas, por quantil: cada faixa fica com mais ou menos
 * o mesmo número de estados. Com matrícula, que é muito desigual entre os
 * estados, faixas de largura igual deixariam quase o país inteiro na primeira.
 */
export function classBreaks(values: number[], classes = CLASSES): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  return Array.from({ length: classes }, (_, index) => sorted[Math.min(sorted.length - 1, Math.ceil(((index + 1) * sorted.length) / classes) - 1)]);
}

/** Faixa (0 = mais clara) de um valor. */
export function classOf(value: number, breaks: number[]): number {
  const index = breaks.findIndex((limit) => value <= limit);
  return index < 0 ? Math.max(breaks.length - 1, 0) : index;
}
