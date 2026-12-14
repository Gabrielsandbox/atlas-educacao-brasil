import { SplitBar } from "@/components/charts/static-charts";
import { getObservations } from "@/lib/data/market";
import { formatBillionsBrl, formatBrl, formatCount, formatPercent } from "@/lib/format";
import { financiamentoHeadline } from "@/lib/market/headlines";
import { COLOR } from "@/lib/market/presentation";
import { find, latestYear, share, valueOf } from "@/lib/market/series";

import { KpiStrip } from "../kpi-strip";
import { NoData, PageHeader, Panel } from "../market-ui";

export async function Financiamento() {
  const rows = await getObservations(["fundeb_receita", "fundeb_valor_aluno_min", "fies_matriculas", "prouni_matriculas"]);
  const year = latestYear(rows, "fundeb_receita");
  if (!year) return <><PageHeader title="Financiamento" /><NoData what="financiamento" /></>;

  const revenue = find(rows, { indicator: "fundeb_receita", year });
  const union = valueOf(rows, { indicator: "fundeb_receita", dimension: "uniao", year });
  const states = valueOf(rows, { indicator: "fundeb_receita", dimension: "entes", year });
  const vaaf = valueOf(rows, { indicator: "fundeb_valor_aluno_min", dimension: "vaaf", year });
  const vaat = valueOf(rows, { indicator: "fundeb_valor_aluno_min", dimension: "vaat", year });
  const prouni = valueOf(rows, { indicator: "prouni_matriculas", year });
  const fies = valueOf(rows, { indicator: "fies_matriculas", year });
  const estimated = revenue?.status === "estimativa";
  const unionShare = share(union, revenue?.value);

  return (
    <>
      <PageHeader title="Financiamento" headline={financiamentoHeadline(year, revenue?.value, estimated)} />

      <KpiStrip
        items={[
          {
            label: "Receita do FUNDEB",
            value: revenue ? formatBillionsBrl(revenue.value) : "—",
            detail: estimated ? `estimativa para ${year}` : String(year),
          },
          {
            label: "Complementação da União",
            value: union !== undefined ? formatBillionsBrl(union) : "—",
            detail: unionShare !== undefined ? `${formatPercent(unionShare)} da receita` : undefined,
          },
          {
            label: "Valor mínimo por aluno (VAAF)",
            value: vaaf !== undefined ? formatBrl(vaaf) : "—",
            detail: vaat !== undefined ? `VAAT ${formatBrl(vaat)}` : undefined,
          },
          {
            label: "Matrículas com PROUNI",
            value: prouni !== undefined ? formatCount(prouni) : "—",
            detail: fies !== undefined ? `FIES ${formatCount(fies)}` : undefined,
          },
        ]}
      />

      {union !== undefined && states !== undefined ? (
        <Panel
          className="mt-6"
          title={`De onde vem a receita do FUNDEB em ${year}`}
          footnote={["MEC e Ministério da Fazenda.", revenue?.note].filter(Boolean).join(" ")}
        >
          <SplitBar
            segments={[
              { label: "Estados e municípios", value: states, display: formatBillionsBrl(states), color: COLOR.one },
              { label: "Complementação da União", value: union, display: formatBillionsBrl(union), color: COLOR.three },
            ]}
          />
        </Panel>
      ) : null}
    </>
  );
}
