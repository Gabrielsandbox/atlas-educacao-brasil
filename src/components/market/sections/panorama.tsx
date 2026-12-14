import { ChartCard } from "@/components/charts/chart-card";
import { TrendChart } from "@/components/charts/time-charts";
import { getObservations } from "@/lib/data/market";
import { formatMillions, formatNumber, formatPercent } from "@/lib/format";
import { panoramaHeadline } from "@/lib/market/headlines";
import { MODALITY, deltaOf, statusNote } from "@/lib/market/presentation";
import { latestYear, previous, seriesOf, share, valueOf } from "@/lib/market/series";
import { buildSnapshot } from "@/lib/market/snapshot";

import { KpiStrip } from "../kpi-strip";
import { NoData, PageHeader } from "../market-ui";
import { SnapshotList } from "../snapshot-list";

export async function Panorama() {
  const rows = await getObservations([
    "matriculas_basica",
    "matriculas_superior",
    "matriculas_profissional",
    "ideb",
    "ideb_meta",
    "fundeb_receita",
  ]);

  const basicaYear = latestYear(rows, "matriculas_basica");
  const superiorYear = latestYear(rows, "matriculas_superior");
  if (!basicaYear || !superiorYear) return <><PageHeader title="Panorama" /><NoData what="mercado" /></>;

  const basica = valueOf(rows, { indicator: "matriculas_basica", year: basicaYear })!;
  const basicaPrior = previous(rows, { indicator: "matriculas_basica", year: basicaYear });
  const superior = valueOf(rows, { indicator: "matriculas_superior", year: superiorYear })!;
  const superiorPrior = previous(rows, { indicator: "matriculas_superior", year: superiorYear });
  const ead = valueOf(rows, { indicator: "matriculas_superior", dimension: "ead", year: superiorYear });
  const eadShare = share(ead, superior);

  const superiorSeries = seriesOf(rows, "matriculas_superior", ["total", "presencial", "ead"]);
  const isRecord = superiorSeries.every((point) => (point.total ?? 0) <= superior);

  const idebYear = latestYear(rows, "ideb", "anos_iniciais");
  const ideb = idebYear ? valueOf(rows, { indicator: "ideb", dimension: "anos_iniciais", year: idebYear }) : undefined;
  const idebTarget = idebYear ? valueOf(rows, { indicator: "ideb_meta", dimension: "anos_iniciais", year: idebYear }) : undefined;

  const sections = buildSnapshot(rows);

  return (
    <>
      <PageHeader
        title="Panorama"
        headline={panoramaHeadline(
          { latest: basica, previous: basicaPrior?.value },
          { latest: superior, previous: superiorPrior?.value, isRecord },
        )}
      />

      <KpiStrip
        items={[
          {
            label: "Educação básica",
            value: formatMillions(basica),
            delta: deltaOf(basica, basicaPrior?.value),
            detail: basicaPrior ? `matrículas, sobre ${basicaPrior.year}` : `matrículas em ${basicaYear}`,
          },
          {
            label: "Ensino superior",
            value: formatMillions(superior, 2),
            delta: deltaOf(superior, superiorPrior?.value),
            detail: superiorPrior ? `matrículas, sobre ${superiorPrior.year}` : `matrículas em ${superiorYear}`,
          },
          {
            label: "EaD no superior",
            value: eadShare !== undefined ? formatPercent(eadShare) : "—",
            detail: ead !== undefined ? `${formatMillions(ead, 2)} de matrículas` : undefined,
          },
          {
            label: "IDEB anos iniciais",
            value: ideb !== undefined ? formatNumber(ideb, 1) : "—",
            detail: idebTarget !== undefined ? `meta ${formatNumber(idebTarget, 1)}, edição ${idebYear}` : undefined,
          },
        ]}
      />

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ChartCard
          title="Ensino superior por modalidade"
          description="Milhões de matrículas de graduação."
          legend={MODALITY}
          table={{
            columns: ["Ano", "Presencial", "EaD", "Total"],
            rows: superiorSeries.map((point) => [
              String(point.year),
              point.presencial !== undefined ? formatNumber(point.presencial) : "—",
              point.ead !== undefined ? formatNumber(point.ead) : "—",
              point.total !== undefined ? formatNumber(point.total) : "—",
            ]),
          }}
          footnote={["INEP, Censo da Educação Superior.", statusNote(rows, "matriculas_superior")].filter(Boolean).join(" ")}
        >
          <TrendChart data={superiorSeries} series={MODALITY} />
        </ChartCard>

        <section aria-labelledby="recortes" className="rounded-card border border-line bg-surface">
          <h2 id="recortes" className="px-5 pt-5 font-semibold text-ink">
            Recortes
          </h2>
          <div className="mt-2 px-2 pb-2">
            <SnapshotList items={sections} showTerritory />
          </div>
        </section>
      </div>
    </>
  );
}
