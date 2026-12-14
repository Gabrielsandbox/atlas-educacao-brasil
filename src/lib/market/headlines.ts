// Manchetes das páginas de Mercado, escritas a partir dos dados. Se o número
// mudar no banco, a frase muda junto.

import { formatBillionsBrl, formatNumber, formatPercent } from "@/lib/format";

/** "1,07 milhão de matrículas" ou "714 mil matrículas". */
function enrollmentPhrase(value: number): string {
  const amount = Math.abs(value) / 1_000_000;
  if (amount < 1) return `${formatNumber(Math.abs(value) / 1_000)} mil matrículas`;
  return `${formatNumber(amount, 2)} ${amount < 2 ? "milhão" : "milhões"} de matrículas`;
}

type Trend = { latest: number; previous?: number };

export function panoramaHeadline(basica: Trend, superior: Trend & { isRecord: boolean }): string {
  const base =
    basica.previous === undefined
      ? "A educação básica em números."
      : basica.latest < basica.previous
        ? "A base encolhe."
        : "A base cresce.";
  const top = superior.isRecord
    ? "O superior bate recorde."
    : superior.previous !== undefined && superior.latest < superior.previous
      ? "O superior recua."
      : "O superior avança.";
  return `${base} ${top}`;
}

export function basicaHeadline(year: number, { latest, previous }: Trend): string {
  if (previous === undefined || latest === previous) return `A educação básica em ${year}.`;
  const verb = latest < previous ? "perdeu" : "ganhou";
  return `A educação básica ${verb} ${enrollmentPhrase(latest - previous)} em ${year}.`;
}

export function superiorHeadline(year: number, eadShare: number | undefined): string {
  if (eadShare === undefined) return `O ensino superior em ${year}.`;
  return eadShare > 50
    ? `A distância já responde por ${formatPercent(eadShare)} das matrículas.`
    : `O presencial ainda responde por ${formatPercent(100 - eadShare)} das matrículas.`;
}

export function profissionalHeadline(first: { year: number; value: number }, last: { year: number; value: number }): string {
  if (first.year === last.year) return `${enrollmentPhrase(last.value)} em ${last.year}.`;
  const unit = last.value / 1_000_000 < 2 ? "milhão" : "milhões";
  return `De ${formatNumber(first.value / 1_000_000, 2)} para ${formatNumber(last.value / 1_000_000, 2)} ${unit} entre ${first.year} e ${last.year}.`;
}

export function qualidadeHeadline(stages: { subject: string; plural: boolean; value: number; target?: number }[]): string {
  const measured = stages.filter((stage) => stage.target !== undefined);
  const reached = measured.filter((stage) => stage.value >= (stage.target as number));
  if (measured.length === 0) return "O IDEB por etapa.";
  if (reached.length === measured.length) return "Todas as etapas atingiram a meta.";
  if (reached.length === 0) return "Nenhuma etapa atingiu a meta.";
  if (reached.length === 1) return `Só ${reached[0].subject} ${reached[0].plural ? "atingiram" : "atingiu"} a meta.`;
  return `${reached.length} de ${measured.length} etapas atingiram a meta.`;
}

export function financiamentoHeadline(year: number, total: number | undefined, estimated: boolean): string {
  if (total === undefined) return `O financiamento da educação em ${year}.`;
  return `${formatBillionsBrl(total)} ${estimated ? "estimados" : ""} para o FUNDEB em ${year}.`.replace("  ", " ");
}
