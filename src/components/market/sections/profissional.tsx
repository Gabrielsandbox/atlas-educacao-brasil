import { ChartCard } from "@/components/charts/chart-card";
import { BarList } from "@/components/charts/static-charts";
import { getObservations } from "@/lib/data/market";
import { formatMillions, formatPercent } from "@/lib/format";
import { profissionalHeadline } from "@/lib/market/headlines";
import { deltaOf } from "@/lib/market/presentation";
import { latestYear, seriesOf, valueOf } from "@/lib/market/series";

import { KpiStrip } from "../kpi-strip";
import { NoData, PageHeader } from "../market-ui";

const NETWORKS = [
  { key: "estadual", label: "Estadual" },
  { key: "federal", label: "Federal" },
  { key: "municipal", label: "Municipal" },
];

export async function Profissional() {
  const rows = await getObservations(["matriculas_profissional", "profissional_rede_pct", "profissional_integrada_medio_pct"]);
  const series = seriesOf(rows, "matriculas_profissional", ["total"]);
  if (series.length === 0) return <><PageHeader title="Educação profissional" /><NoData what="educação profissional" /></>;

  const first = series[0];
  const last = series[series.length - 1];
  const shareYear = latestYear(rows, "profissional_rede_pct", "estadual");
  const integratedYear = latestYear(rows, "profissional_integrada_medio_pct");
  const integrated = integratedYear ? valueOf(rows, { indicator: "profissional_integrada_medio_pct", year: integratedYear }) : undefined;
  const networks = NETWORKS.map((item) => ({
    ...item,
    value: shareYear ? valueOf(rows, { indicator: "profissional_rede_pct", dimension: item.key, year: shareYear }) : undefined,
  })).filter((item): item is (typeof NETWORKS)[number] & { value: number } => item.value !== undefined);
  const federal = networks.find((item) => item.key === "federal");

  return (
    <>
      <PageHeader
        title="Educação profissional"
        headline={profissionalHeadline({ year: first.year, value: first.total! }, { year: last.year, value: last.total! })}
      />

      <KpiStrip
        items={[
          {
            label: `Matrículas em ${last.year}`,
            value: formatMillions(last.total!, 2),
            delta: first.year !== last.year ? deltaOf(last.total, first.total) : undefined,
            detail: first.year !== last.year ? `desde ${first.year}` : undefined,
          },
          {
            label: "Integração com o médio",
            value: integrated !== undefined ? formatPercent(integrated) : "—",
            detail: integrated !== undefined ? `Censo Escolar ${integratedYear}` : undefined,
          },
          {
            label: "Rede federal",
            value: federal ? formatPercent(federal.value) : "—",
            detail: "Institutos federais e Cefets",
          },
          {
            label: `Matrículas em ${first.year}`,
            value: formatMillions(first.total!, 2),
            detail: "início da série",
          },
        ]}
      />

      {networks.length ? (
        <ChartCard
          className="mt-6"
          title={`Matrículas por rede em ${shareYear}`}
          description="Participação de cada rede pública na educação profissional."
          table={{
            columns: ["Rede", "Participação"],
            rows: networks.map((item) => [item.label, formatPercent(item.value)]),
          }}
          footnote="INEP, Censo Escolar. A Plataforma Nilo Peçanha acompanha a Rede Federal."
        >
          <BarList max={100} rows={networks.map((item) => ({ label: item.label, value: item.value, display: formatPercent(item.value) }))} />
        </ChartCard>
      ) : null}
    </>
  );
}
