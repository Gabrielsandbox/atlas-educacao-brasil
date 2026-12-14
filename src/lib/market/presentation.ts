// Como cada dimensão aparece na tela: nome e cor. A cor acompanha a entidade
// (presencial é sempre a mesma cor), nunca a posição dela no gráfico.

import { formatDelta } from "@/lib/format";

import { percentChange, type Observation } from "./series";

export const COLOR = {
  one: "#19a59b",
  two: "#e0762f",
  three: "#9887ef",
} as const;

export const MODALITY = [
  { key: "presencial", label: "Presencial", color: COLOR.one },
  { key: "ead", label: "EaD", color: COLOR.two },
];

export const NETWORK = [
  { key: "publica", label: "Rede pública", color: COLOR.one },
  { key: "privada", label: "Rede privada", color: COLOR.three },
];

// `subject` e `plural` servem para escrever a manchete com a concordância certa.
export const IDEB_STAGES = [
  { key: "anos_iniciais", label: "Anos iniciais", subject: "os anos iniciais", plural: true },
  { key: "anos_finais", label: "Anos finais", subject: "os anos finais", plural: true },
  { key: "ensino_medio", label: "Ensino médio", subject: "o ensino médio", plural: false },
];

/** Variação percentual pronta para o KpiStrip, ou undefined sem base de comparação. */
export function deltaOf(current: number | undefined, base: number | undefined) {
  const change = percentChange(current, base);
  return change === undefined ? undefined : { text: formatDelta(change), sign: Math.sign(change) };
}

/** Frase sobre os anos cujo valor não é oficial, para a nota do gráfico. */
export function statusNote(rows: Observation[], indicator: string): string | undefined {
  const of = (status: Observation["status"]) =>
    [...new Set(rows.filter((row) => row.indicator === indicator && row.territory === "BR" && row.status === status).map((row) => row.year))].sort();
  // Lista os anos um a um: a série tem buracos, e "de 2023 a 2025" incluiria 2024 sem ser verdade.
  const span = (years: number[]) =>
    years.length > 1 ? `de ${years.slice(0, -1).join(", ")} e ${years[years.length - 1]}` : `de ${years[0]}`;

  const parts: string[] = [];
  const rebuilt = of("reconstrucao");
  if (rebuilt.length) parts.push(`Os valores ${span(rebuilt)} foram reconstruídos a partir das notas estatísticas.`);
  const rounded = of("aproximado").filter((year) => !rebuilt.includes(year));
  if (rounded.length) parts.push(`Parte dos valores ${span(rounded)} está arredondada.`);
  return parts.length ? parts.join(" ") : undefined;
}
