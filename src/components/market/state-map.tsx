import { ChartCard } from "@/components/charts/chart-card";
import { getProfile } from "@/lib/data/school";
import { ufNames } from "@/lib/escola/lugar";
import { ufTotals } from "@/lib/escola/territorio";
import { formatNumber, formatPercent } from "@/lib/format";
import { ufRows } from "@/lib/market/uf-map";

import { BrazilMap } from "./brazil-map";

/** A educação básica em cada estado: o mapa, o painel do estado e a mesma leitura em tabela. */
export async function StateMap() {
  const profile = await getProfile();
  const rows = ufRows(ufTotals(), ufNames);
  if (rows.length === 0) return null;

  return (
    <ChartCard
      title="A educação básica em cada estado"
      description="Passe o mouse ou toque em um estado para ver os números dele."
      table={{
        columns: ["Estado", "Matrículas", "Infantil", "Fundamental", "Médio", "Rede privada", "Tempo integral"],
        rows: rows.map((row) => [
          row.nome,
          formatNumber(row.mat),
          formatNumber(row.inf),
          formatNumber(row.fund),
          formatNumber(row.med),
          formatPercent(row.privShare),
          formatPercent(row.integralShare),
        ]),
      }}
      footnote="INEP, microdados do Censo Escolar 2024, somados por município. População: IBGE, Censo Demográfico 2022. Malha dos estados: IBGE."
    >
      <BrazilMap rows={rows} initial={profile?.state ?? "SP"} />
    </ChartCard>
  );
}
