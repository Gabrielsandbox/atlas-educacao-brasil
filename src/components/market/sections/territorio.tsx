import Link from "next/link";

import { cn } from "@/lib/cn";
import { getObservations, getStates } from "@/lib/data/market";
import { formatMillions, formatNumber } from "@/lib/format";
import { byTerritory, latestYear, type Observation } from "@/lib/market/series";

import { NoData, PageHeader } from "../market-ui";

function latestStateYear(rows: Observation[], indicator: string, dimension: string): number | undefined {
  const years = rows.filter((row) => row.indicator === indicator && row.dimension === dimension && row.territory !== "BR").map((row) => row.year);
  return years.length ? Math.max(...years) : undefined;
}

export async function Territorio({ ordem }: { ordem: string | string[] | undefined }) {
  const [rows, states] = await Promise.all([getObservations(["matriculas_basica", "ideb"]), getStates()]);
  const enrollmentYear = latestStateYear(rows, "matriculas_basica", "total");
  const idebYear = latestStateYear(rows, "ideb", "anos_iniciais");
  if (!enrollmentYear && !idebYear) return <><PageHeader title="Território" /><NoData what="estados" /></>;

  const enrollment = enrollmentYear ? byTerritory(rows, "matriculas_basica", enrollmentYear) : new Map<string, number>();
  const ideb = idebYear ? byTerritory(rows, "ideb", idebYear, "anos_iniciais") : new Map<string, number>();
  const sortByIdeb = ordem === "ideb";

  const table = states
    .map((state) => ({ ...state, enrollment: enrollment.get(state.code), ideb: ideb.get(state.code) }))
    .filter((state) => state.enrollment !== undefined || state.ideb !== undefined)
    .sort((a, b) => (sortByIdeb ? (b.ideb ?? -1) - (a.ideb ?? -1) : (b.enrollment ?? -1) - (a.enrollment ?? -1)));

  const maxEnrollment = Math.max(...table.map((state) => state.enrollment ?? 0));
  const approximate = rows.some((row) => row.indicator === "matriculas_basica" && row.territory !== "BR" && row.status === "aproximado");
  const national = latestYear(rows, "ideb", "anos_iniciais");
  const nationalIdeb = national ? rows.find((row) => row.indicator === "ideb" && row.territory === "BR" && row.year === idebYear && row.dimension === "anos_iniciais")?.value : undefined;

  return (
    <>
      <PageHeader title="Território" headline="Onde está a matrícula e como cada estado se sai no IDEB.">
        <nav aria-label="Ordenar por" className="flex rounded-control bg-sunken p-0.5 text-sm">
          {[
            { href: "/mercado/territorio", label: "Matrículas", active: !sortByIdeb },
            { href: "/mercado/territorio?ordem=ideb", label: "IDEB", active: sortByIdeb },
          ].map((option) => (
            <Link
              key={option.label}
              href={option.href}
              scroll={false}
              aria-current={option.active ? "true" : undefined}
              className={cn(
                "flex h-8 items-center rounded-md px-3 font-medium transition-colors",
                option.active ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink",
              )}
            >
              {option.label}
            </Link>
          ))}
        </nav>
      </PageHeader>

      <section className="rounded-card border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <caption className="sr-only">
              Matrículas na educação básica e IDEB dos anos iniciais por estado, em ordem de {sortByIdeb ? "IDEB" : "matrículas"}.
            </caption>
            <thead>
              <tr className="border-b border-line text-left text-ink-2">
                <th scope="col" className="w-10 py-3 pl-5 font-medium">#</th>
                <th scope="col" className="py-3 font-medium">Estado</th>
                <th scope="col" className="py-3 pl-4 font-medium" colSpan={2}>
                  Matrículas na básica{enrollmentYear ? `, ${enrollmentYear}` : ""}
                </th>
                <th scope="col" className="py-3 pr-5 pl-4 text-right font-medium">
                  IDEB anos iniciais{idebYear ? `, ${idebYear}` : ""}
                </th>
              </tr>
            </thead>
            <tbody>
              {table.map((state, index) => (
                <tr key={state.code} className="border-b border-line last:border-0 hover:bg-paper">
                  <td className="py-2.5 pl-5 text-ink-3">{index + 1}</td>
                  <th scope="row" className="py-2.5 text-left font-medium text-ink">
                    {state.name} <span className="font-normal text-ink-3">{state.code}</span>
                  </th>
                  <td className="w-[38%] py-2.5 pl-4">
                    <span className="block h-3 rounded-r-[4px] bg-sunken">
                      <span
                        className="block h-full rounded-r-[4px] bg-series-1"
                        style={{ width: `${state.enrollment && maxEnrollment ? (state.enrollment / maxEnrollment) * 100 : 0}%` }}
                      />
                    </span>
                  </td>
                  <td className="w-20 py-2.5 pl-3 text-right font-medium text-ink">
                    {state.enrollment !== undefined ? formatMillions(state.enrollment) : "—"}
                  </td>
                  <td className="py-2.5 pr-5 pl-4 text-right font-medium text-ink">
                    {state.ideb !== undefined ? formatNumber(state.ideb, 1) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-5 py-3 text-sm text-ink-3">
          {table.length} de {states.length} estados com dado.
          {nationalIdeb !== undefined ? ` IDEB nacional dos anos iniciais: ${formatNumber(nationalIdeb, 1)}.` : ""}
          {approximate ? " As matrículas por estado estão em ordem de grandeza e não substituem a sinopse do INEP." : ""}
        </p>
      </section>
    </>
  );
}
