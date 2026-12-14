import { ChartCard } from "@/components/charts/chart-card";
import { SplitBar } from "@/components/charts/static-charts";
import { TrendChart } from "@/components/charts/time-charts";
import { getObservations } from "@/lib/data/market";
import { formatCount, formatMillions, formatNumber, formatPercent } from "@/lib/format";
import { superiorHeadline } from "@/lib/market/headlines";
import { MODALITY, NETWORK, deltaOf, statusNote } from "@/lib/market/presentation";
import { previous, seriesOf, share, valueOf, yearsOf } from "@/lib/market/series";

import { KpiStrip } from "../kpi-strip";
import { NoData, PageHeader, Panel, YearPicker, pickYear } from "../market-ui";

const INDICATOR = "matriculas_superior";

export async function Superior({ ano }: { ano: string | string[] | undefined }) {
  const rows = await getObservations([INDICATOR, "ingressantes_superior", "ies_superior"]);
  const years = yearsOf(rows, INDICATOR);
  if (years.length === 0) return <><PageHeader title="Ensino superior" /><NoData what="ensino superior" /></>;

  const year = pickYear(years, ano);
  const at = (dimension: string) => valueOf(rows, { indicator: INDICATOR, dimension, year });
  const before = (dimension: string) => previous(rows, { indicator: INDICATOR, dimension, year });
  const total = at("total");
  const prior = before("total");
  const eadShare = share(at("ead"), total);
  const privateShare = share(at("privada"), total);

  const series = seriesOf(rows, INDICATOR, ["total", "presencial", "ead"]);
  const others = [
    { label: "Ingressantes", value: valueOf(rows, { indicator: "ingressantes_superior", year }) },
    { label: "Instituições", value: valueOf(rows, { indicator: "ies_superior", year }) },
    { label: "Matrículas semipresenciais", value: at("semipresencial") },
  ].filter((item): item is { label: string; value: number } => item.value !== undefined);

  const network = NETWORK.map((item) => ({ ...item, value: at(item.key) })).filter(
    (item): item is (typeof NETWORK)[number] & { value: number } => item.value !== undefined,
  );

  return (
    <>
      <PageHeader title="Ensino superior" headline={superiorHeadline(year, eadShare)}>
        <YearPicker years={years} selected={year} basePath="/mercado/superior" />
      </PageHeader>

      <KpiStrip
        items={[
          {
            label: `Matrículas em ${year}`,
            value: total !== undefined ? formatMillions(total, 2) : "—",
            delta: deltaOf(total, prior?.value),
            detail: prior ? `sobre ${prior.year}` : "primeiro ano da série",
          },
          {
            label: "EaD",
            value: at("ead") !== undefined ? formatMillions(at("ead")!, 2) : "—",
            detail: eadShare !== undefined ? `${formatPercent(eadShare)} das matrículas` : undefined,
          },
          {
            label: "Presencial",
            value: at("presencial") !== undefined ? formatMillions(at("presencial")!, 2) : "—",
            delta: deltaOf(at("presencial"), before("presencial")?.value),
            detail: before("presencial") ? `sobre ${before("presencial")!.year}` : undefined,
          },
          {
            label: "Rede privada",
            value: privateShare !== undefined ? formatPercent(privateShare) : "—",
            detail: privateShare !== undefined ? "das matrículas" : `sem dado para ${year}`,
          },
        ]}
      />

      <ChartCard
        className="mt-6"
        title="Matrículas por modalidade"
        description="Milhões de matrículas de graduação."
        legend={MODALITY}
        table={{
          columns: ["Ano", "Presencial", "EaD", "Total"],
          rows: series.map((point) => [
            String(point.year),
            point.presencial !== undefined ? formatNumber(point.presencial) : "—",
            point.ead !== undefined ? formatNumber(point.ead) : "—",
            point.total !== undefined ? formatNumber(point.total) : "—",
          ]),
        }}
        footnote={["INEP, Censo da Educação Superior.", statusNote(rows, INDICATOR)].filter(Boolean).join(" ")}
      >
        <TrendChart data={series} series={MODALITY} />
      </ChartCard>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {network.length === 2 ? (
          <Panel title={`Matrículas por rede em ${year}`}>
            <SplitBar segments={network.map((item) => ({ ...item, display: formatMillions(item.value, 2) }))} />
          </Panel>
        ) : null}
        {others.length ? (
          <Panel title={`Outros números de ${year}`}>
            <dl className="flex flex-col divide-y divide-line">
              {others.map((item) => (
                <div key={item.label} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                  <dt className="text-ink-2">{item.label}</dt>
                  <dd className="font-semibold text-ink">{formatCount(item.value)}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        ) : null}
      </div>
    </>
  );
}
