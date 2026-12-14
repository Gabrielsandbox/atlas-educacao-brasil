import { Search } from "lucide-react";
import Link from "next/link";

import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getObservations } from "@/lib/data/market";
import { int } from "@/lib/escola/atlas-data";
import { cite } from "@/lib/escola/fontes";
import { ufNames } from "@/lib/escola/lugar";
import { searchMunicipios, ufTotals } from "@/lib/escola/territorio";
import { formatNumber, formatPercent } from "@/lib/format";
import { byTerritory, type Observation } from "@/lib/market/series";

import { PageHeader, Panel } from "../market-ui";

function latestStateYear(rows: Observation[], indicator: string, dimension: string): number | undefined {
  const years = rows.filter((row) => row.indicator === indicator && row.dimension === dimension && row.territory !== "BR").map((row) => row.year);
  return years.length ? Math.max(...years) : undefined;
}

const pct = (part: number, total: number) => (total ? formatPercent((part / total) * 100) : "—");

type Props = { ordem: string | string[] | undefined; q: string | string[] | undefined };

export async function Territorio({ ordem, q }: Props) {
  const rows = await getObservations(["ideb"]);
  const idebYear = latestStateYear(rows, "ideb", "anos_iniciais");
  const ideb = idebYear ? byTerritory(rows, "ideb", idebYear, "anos_iniciais") : new Map<string, number>();
  const sortByIdeb = ordem === "ideb";

  // Soma do microdado do Censo Escolar 2024 por município: cobre os 27 estados.
  const states = ufTotals()
    .map((state) => ({ ...state, name: ufNames[state.uf] ?? state.uf, ideb: ideb.get(state.uf) }))
    .sort((a, b) => (sortByIdeb ? (b.ideb ?? -1) - (a.ideb ?? -1) : b.mat - a.mat));
  const maxEnrollment = Math.max(...states.map((state) => state.mat));

  const query = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 60) ?? "";
  const found = query ? searchMunicipios(query) : [];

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

      <Panel title="Buscar um município" description="Matrícula, rede e idade de qualquer um dos 5.570 municípios.">
        <form action="/mercado/territorio" role="search" className="flex max-w-md gap-2">
          <label htmlFor="municipio" className="sr-only">
            Nome do município
          </label>
          <div className="relative flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" />
            <input
              id="municipio"
              name="q"
              type="search"
              defaultValue={query}
              required
              minLength={2}
              placeholder="Ex.: Caruaru"
              className="h-10 w-full rounded-control border border-line-strong bg-surface pr-3 pl-9 text-[15px] text-ink placeholder:text-ink-3 hover:border-ink-3 focus-visible:outline-offset-0"
            />
          </div>
          <button type="submit" className={buttonClass("secondary")}>
            Buscar
          </button>
        </form>

        {query && found.length === 0 ? (
          <p className="mt-4 text-ink-2" role="status">
            Nenhum município com “{query}” no nome. Confira a grafia.
          </p>
        ) : null}
        {found.length > 0 ? (
          <ul className="mt-4 divide-y divide-line border-t border-line" aria-label={`Municípios com “${query}”`}>
            {found.map((city) => (
              <li key={city.id} className="grid gap-x-8 gap-y-1 py-3 last:pb-0 md:grid-cols-[minmax(0,1fr)_auto]">
                <p className="font-medium text-ink">
                  {city.nome} <span className="font-normal text-ink-3">{city.uf}</span>
                </p>
                <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                  {[
                    { label: "Matrículas", value: int(city.mat) },
                    { label: "Privada", value: pct(city.priv, city.mat) },
                    { label: "Integral", value: pct(city.integral, city.mat) },
                    { label: "0 a 17 anos", value: int((city.p04 ?? 0) + (city.p59 ?? 0) + (city.p1014 ?? 0) + (city.p1517 ?? 0)) },
                  ].map((item) => (
                    <div key={item.label} className="flex items-baseline gap-1.5">
                      <dt className="text-ink-2">{item.label}</dt>
                      <dd className="font-semibold text-ink">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        ) : null}
      </Panel>

      <section className="mt-6 rounded-card border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">
              Matrículas na educação básica, participação da rede privada e do tempo integral e IDEB dos anos iniciais por estado, em ordem de{" "}
              {sortByIdeb ? "IDEB" : "matrículas"}.
            </caption>
            <thead>
              <tr className="border-b border-line text-left text-ink-2">
                <th scope="col" className="w-10 py-3 pl-5 font-medium">#</th>
                <th scope="col" className="py-3 font-medium">Estado</th>
                <th scope="col" className="py-3 pl-4 font-medium" colSpan={2}>Matrículas na básica, 2024</th>
                <th scope="col" className="py-3 pl-4 text-right font-medium">Rede privada</th>
                <th scope="col" className="py-3 pl-4 text-right font-medium">Tempo integral</th>
                <th scope="col" className="py-3 pr-5 pl-4 text-right font-medium">IDEB anos iniciais{idebYear ? `, ${idebYear}` : ""}</th>
              </tr>
            </thead>
            <tbody>
              {states.map((state, index) => (
                <tr key={state.uf} className="border-b border-line last:border-0 hover:bg-paper">
                  <td className="py-2.5 pl-5 text-ink-3">{index + 1}</td>
                  <th scope="row" className="py-2.5 text-left font-medium whitespace-nowrap text-ink">
                    {state.name} <span className="font-normal text-ink-3">{state.uf}</span>
                  </th>
                  <td className="w-[28%] py-2.5 pl-4">
                    <span className="block h-3 rounded-r-[4px] bg-sunken">
                      <span className="block h-full rounded-r-[4px] bg-series-1" style={{ width: `${(state.mat / maxEnrollment) * 100}%` }} />
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-right font-medium whitespace-nowrap text-ink">{int(state.mat)}</td>
                  <td className="py-2.5 pl-4 text-right text-ink">{pct(state.priv, state.mat)}</td>
                  <td className="py-2.5 pl-4 text-right text-ink">{pct(state.integral, state.mat)}</td>
                  <td className="py-2.5 pr-5 pl-4 text-right font-medium text-ink">{state.ideb !== undefined ? formatNumber(state.ideb, 1) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-5 py-3 text-sm text-ink-3">
          {cite.censo2024}, soma por município. IDEB: INEP, {ideb.size} de {states.length} estados com dado na base.
        </p>
      </section>
    </>
  );
}
