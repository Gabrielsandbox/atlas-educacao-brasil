import { ChartCard } from "@/components/charts/chart-card";
import { BulletRows } from "@/components/charts/static-charts";
import { getObservations } from "@/lib/data/market";
import { formatDelta, formatNumber } from "@/lib/format";
import { qualidadeHeadline } from "@/lib/market/headlines";
import { IDEB_STAGES } from "@/lib/market/presentation";
import { latestYear, previous, valueOf } from "@/lib/market/series";

import { KpiStrip, type Kpi } from "../kpi-strip";
import { NoData, PageHeader } from "../market-ui";

export async function Qualidade() {
  const rows = await getObservations(["ideb", "ideb_meta"]);
  const year = latestYear(rows, "ideb", "anos_iniciais");
  if (!year) return <><PageHeader title="Qualidade" /><NoData what="IDEB" /></>;

  const stages = IDEB_STAGES.map((stage) => {
    const prior = previous(rows, { indicator: "ideb", dimension: stage.key, year });
    return {
      ...stage,
      value: valueOf(rows, { indicator: "ideb", dimension: stage.key, year }),
      prior,
      target: valueOf(rows, { indicator: "ideb_meta", dimension: stage.key, year }),
    };
  }).filter((stage): stage is typeof stage & { value: number } => stage.value !== undefined);

  const priorYear = stages.find((stage) => stage.prior)?.prior?.year;
  const publicInitial = valueOf(rows, { indicator: "ideb", dimension: "anos_iniciais_publica", year });

  const kpis: Kpi[] = stages.map((stage) => {
    const change = stage.prior ? stage.value - stage.prior.value : undefined;
    return {
      label: stage.label,
      value: formatNumber(stage.value, 1),
      delta: change !== undefined ? { text: formatDelta(change, 1, ""), sign: Math.sign(change) } : undefined,
      detail: stage.target !== undefined ? `meta ${formatNumber(stage.target, 1)}` : undefined,
    };
  });
  if (publicInitial !== undefined) {
    kpis.push({ label: "Anos iniciais, rede pública", value: formatNumber(publicInitial, 1), detail: `IDEB ${year}` });
  }

  return (
    <>
      <PageHeader title="Qualidade" headline={qualidadeHeadline(stages)} />
      <KpiStrip items={kpis} />

      <ChartCard
        className="mt-6"
        title="IDEB por etapa"
        description="Índice de 0 a 10. O traço vertical marca a meta nacional."
        table={{
          columns: ["Etapa", ...(priorYear ? [String(priorYear)] : []), String(year), "Meta"],
          rows: stages.map((stage) => [
            stage.label,
            ...(priorYear ? [stage.prior ? formatNumber(stage.prior.value, 1) : "—"] : []),
            formatNumber(stage.value, 1),
            stage.target !== undefined ? formatNumber(stage.target, 1) : "—",
          ]),
        }}
        footnote="INEP, IDEB."
      >
        <BulletRows
          max={10}
          previousLabel={priorYear ? String(priorYear) : "Edição anterior"}
          currentLabel={String(year)}
          rows={stages.map((stage) => ({
            label: stage.label,
            previous: stage.prior?.value,
            current: stage.value,
            target: stage.target,
            currentDisplay: formatNumber(stage.value, 1),
          }))}
        />
      </ChartCard>
    </>
  );
}
