import { Link } from "@tanstack/react-router";
import { int } from "@/lib/atlas-data";
import { cite } from "@/lib/fontes";
import { reading, type Band, type PlaceReading } from "@/lib/lugar";
import { useSchool } from "@/lib/school";
import { Ask } from "@/components/shell/ask";

export function LugarView() {
  const school = useSchool();
  const profile = school.profile;
  const place = school.place;
  if (!profile || !place) return <p className="text-sm text-muted">A ficha da instituição ainda não foi salva.</p>;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 md:py-10">
      <p className="font-mono text-xs text-faint">A mesma leitura · Lugar</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        {place.cityLabel}
        {place.uf ? `, ${place.stateName}` : ""}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Censo escolar de 2024 e idade do Censo Demográfico de 2022, da cidade e do estado que estão na ficha. A ação sai dessa conta, não da média do Brasil.
      </p>
      {!place.municipio ? (
        <p className="mt-3 text-sm text-muted">
          Não achei “{profile.city || "a cidade"}” em {place.uf || "a UF"}.{" "}
          <Link to="/conta" className="text-fg underline-offset-4 hover:underline">
            Ajustar a ficha
          </Link>
        </p>
      ) : null}

      <section className="mt-10">
        <h2 className="text-sm font-medium">Idade e matrícula</h2>
        <p className="mt-1 font-mono text-xs text-faint">
          {cite.censo2024} · {cite.ibgeMun}
        </p>
        <div className="mt-4 border-t border-line">
          {place.stateBands.map((band) => (
            <BandBlock key={band.id} band={band} city={place.cityBands.find((item) => item.id === band.id) ?? null} place={place} />
          ))}
        </div>
        <p className="mt-3 text-xs leading-5 text-faint">
          O fundamental oficial é de 6 a 14 anos. A faixa de 5 a 14 inclui um ano a mais. Matrícula acima da idade não é sobra de vaga.
        </p>
      </section>

      {place.gaps.length > 0 ? (
        <section className="mt-10 border-t border-line pt-8">
          <h2 className="text-sm font-medium">Onde o estado ainda tem idade fora da escola</h2>
          <p className="mt-1 text-sm text-muted">
            {place.gapStage} em {place.stateName}. Os cinco municípios com a maior diferença. A sua cidade fica de fora desta lista.
          </p>
          <ul className="mt-4 border-t border-line">
            {place.gaps.map((gap) => (
              <li key={gap.nome} className="flex items-baseline justify-between gap-4 border-b border-line py-3 text-sm">
                <span>{gap.nome}</span>
                <span className="font-mono text-xs text-muted">
                  {int(gap.age - gap.enrolled)} a mais na idade
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {place.actions.length > 0 ? (
        <section className="mt-10 border-t border-line pt-8">
          <h2 className="font-mono text-xs text-accent">O que fazer com esta demografia</h2>
          <ol className="mt-2">
            {place.actions.map((action, index) => (
              <li key={action.title} className="border-b border-line py-6">
                <p className="font-mono text-xs text-accent">0{index + 1}</p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight">{action.title}</h3>
                <p className="mt-3 text-sm leading-relaxed">{action.move}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted">{action.why}</p>
                <p className="mt-3 font-mono text-xs text-faint">{action.source}</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </main>
  );
}

function BandBlock({ band, city, place }: { band: Band; city: Band | null; place: PlaceReading }) {
  return (
    <article className="border-b border-line py-5">
      <h3 className="text-sm font-medium">
        {band.stage}
        <span className="font-normal text-muted"> · {band.ageLabel}</span>
      </h3>
      {city ? <Line scope={place.cityLabel} band={city} /> : null}
      <Line scope={place.stateName} band={band} />
    </article>
  );
}

function Line({ scope, band }: { scope: string; band: Band }) {
  return (
    <p className="mt-2 text-sm leading-relaxed">
      <span className="text-muted">{scope}. </span>
      <span className="font-mono tabular-nums">{int(band.enrolled)}</span> matrículas
      <span className="text-muted"> para </span>
      <span className="font-mono tabular-nums">{int(band.age)}</span> pessoas.
      <span className="text-muted"> {reading(band.enrolled, band.age)}. </span>
      <Ask q={`Em ${scope}, ${band.stage}: ${int(band.enrolled)} matrículas para ${int(band.age)} pessoas de ${band.ageLabel}. O que isso muda na minha escola?`}>
        Perguntar
      </Ask>
    </p>
  );
}
