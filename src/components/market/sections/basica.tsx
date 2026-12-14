import { ChartCard } from "@/components/charts/chart-card";
import { StackedBars } from "@/components/charts/time-charts";
import { getObservations } from "@/lib/data/market";
import { formatDelta, formatMillions, formatNumber, formatPercent } from "@/lib/format";
import { basicaHeadline } from "@/lib/market/headlines";
import { NETWORK, deltaOf } from "@/lib/market/presentation";
import { percentChange, previous, seriesOf, share, valueOf, yearsOf } from "@/lib/market/series";

import { KpiStrip } from "../kpi-strip";
import { NoData, PageHeader, YearPicker, pickYear } from "../market-ui";

const INDICATOR = "matriculas_basica";

export async function Basica({ ano }: { ano: string | string[] | undefined }) {
  const rows = await getObservations([INDICATOR, "escolas_basica"]);
  const years = yearsOf(rows, INDICATOR);
  if (years.length === 0) return <><PageHeader title="Educação básica" /><NoData what="educação básica" /></>;

  const year = pickYear(years, ano);
  const at = (dimension: string) => valueOf(rows, { indicator: INDICATOR, dimension, year });
  const before = (dimension: string) => previous(rows, { indicator: INDICATOR, dimension, year });
  const total = at("total") ?? 0;
  const prior = before("total");
  const schools = valueOf(rows, { indicator: "escolas_basica", year });
  const privateShare = share(at("privada"), total);

  const series = seriesOf(rows, INDICATOR, ["total", "publica", "privada"]);

  return (
    <>
      <PageHeader title="Educação básica" headline={basicaHeadline(year, { latest: total, previous: prior?.value })}>
        <YearPicker years={years} selected={year} basePath="/mercado/basica" />
      </PageHeader>

      <KpiStrip
        items={[
          {
            label: `Matrículas em ${year}`,
            value: formatMillions(total, 2),
            delta: deltaOf(total, prior?.value),
            detail: prior ? `sobre ${prior.year}` : "primeiro ano da série",
          },
          {
            label: "Rede pública",
            value: at("publica") !== undefined ? formatMillions(at("publica")!, 2) : "—",
            delta: deltaOf(at("publica"), before("publica")?.value),
            detail: prior ? `sobre ${prior.year}` : undefined,
          },
          {
            label: "Rede privada",
            value: at("privada") !== undefined ? formatMillions(at("privada")!, 2) : "—",
            detail: privateShare !== undefined ? `${formatPercent(privateShare)} das matrículas` : undefined,
          },
          {
            label: "Escolas",
            value: schools !== undefined ? formatNumber(schools) : "—",
            detail: schools !== undefined ? `no Censo Escolar ${year}` : `sem dado para ${year}`,
          },
        ]}
      />

      <ChartCard
        className="mt-6"
        title="Matrículas por rede"
        description="Milhões de matrículas, da creche ao ensino médio."
        legend={NETWORK}
        table={{
          columns: ["Ano", "Pública", "Privada", "Total", "Variação"],
          rows: series.map((point, index) => {
            const change = percentChange(point.total, series[index - 1]?.total);
            return [
              String(point.year),
              point.publica !== undefined ? formatNumber(point.publica) : "—",
              point.privada !== undefined ? formatNumber(point.privada) : "—",
              point.total !== undefined ? formatNumber(point.total) : "—",
              change !== undefined ? formatDelta(change) : "—",
            ];
          }),
        }}
        footnote="INEP, Censo Escolar."
      >
        <StackedBars data={series} series={NETWORK} />
      </ChartCard>
    </>
  );
}
