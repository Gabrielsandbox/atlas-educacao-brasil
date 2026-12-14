// Resumo do mercado em uma linha por recorte, usado no Panorama e no Feed.

import { formatBillionsBrl, formatMillions, formatNumber } from "@/lib/format";

import { latestYear, seriesOf, valueOf, type Observation } from "./series";

export const SNAPSHOT_INDICATORS = ["matriculas_basica", "matriculas_superior", "matriculas_profissional", "ideb", "fundeb_receita"];

export type SnapshotItem = { href: string; label: string; value: string; detail: string; trend: number[] };

export function buildSnapshot(rows: Observation[]): SnapshotItem[] {
  const items: SnapshotItem[] = [];

  const enrollment = [
    { indicator: "matriculas_basica", href: "/mercado/basica", label: "Educação básica", digits: 1 },
    { indicator: "matriculas_superior", href: "/mercado/superior", label: "Ensino superior", digits: 1 },
    { indicator: "matriculas_profissional", href: "/mercado/profissional", label: "Profissional", digits: 2 },
  ];
  for (const { indicator, href, label, digits } of enrollment) {
    const series = seriesOf(rows, indicator, ["total"]).filter((point) => point.total !== undefined);
    const last = series[series.length - 1];
    if (!last) continue;
    items.push({
      href,
      label,
      value: formatMillions(last.total!, digits),
      detail: `matrículas em ${last.year}`,
      trend: series.map((point) => point.total!),
    });
  }

  const idebYear = latestYear(rows, "ideb", "anos_iniciais");
  const ideb = idebYear ? valueOf(rows, { indicator: "ideb", dimension: "anos_iniciais", year: idebYear }) : undefined;
  if (ideb !== undefined) {
    items.push({ href: "/mercado/qualidade", label: "Qualidade", value: formatNumber(ideb, 1), detail: `IDEB anos iniciais, ${idebYear}`, trend: [] });
  }

  const fundebYear = latestYear(rows, "fundeb_receita");
  const fundeb = fundebYear ? valueOf(rows, { indicator: "fundeb_receita", year: fundebYear }) : undefined;
  if (fundeb !== undefined) {
    items.push({ href: "/mercado/financiamento", label: "Financiamento", value: formatBillionsBrl(fundeb), detail: `FUNDEB em ${fundebYear}`, trend: [] });
  }

  return items;
}
