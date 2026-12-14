// As quatro telas da leitura da escola. Todas recebem a mesma leitura pronta:
// nada aqui decide regra, só mostra o que src/lib/escola calculou.

import Link from "next/link";

import { PageHeader, Panel } from "@/components/market/market-ui";
import { cn } from "@/lib/cn";
import type { School } from "@/lib/data/school";
import type { Action } from "@/lib/escola/acoes";
import { int } from "@/lib/escola/atlas-data";
import type { ToolCategory } from "@/lib/escola/ferramentas";
import { cite } from "@/lib/escola/fontes";
import { reading, type Band } from "@/lib/escola/lugar";

import { Ask } from "./ask";

const linkClass = "font-medium text-brand-strong underline-offset-4 hover:underline";

function Lede({ children }: { children: React.ReactNode }) {
  return <p className="-mt-2 mb-6 max-w-2xl text-ink-2">{children}</p>;
}

function Source({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm text-ink-3">{children}</p>;
}

/** Posição numa lista ordenada por peso: 1 é o que mais importa para esta escola. */
function Rank({ n }: { n: number }) {
  return (
    <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong">
      {n}
    </span>
  );
}

function FixProfile({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-6 rounded-control border border-line-strong bg-surface px-4 py-3 text-sm text-ink-2">
      {children}{" "}
      <Link href="/instituicao" className={linkClass}>
        Ajustar a ficha
      </Link>
    </p>
  );
}

// ---------------------------------------------------------------------------
// Lugar
// ---------------------------------------------------------------------------

/** Duas barras na mesma escala: pessoas na idade e matrículas. Não é taxa de atendimento. */
function BandLine({ scope, band }: { scope: string; band: Band }) {
  const max = Math.max(band.age, band.enrolled, 1);
  return (
    <div className="grid gap-x-6 gap-y-2 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div>
        <p className="font-medium text-ink">{scope}</p>
        <p className="text-sm text-ink-2">
          {int(band.enrolled)} matrículas para {int(band.age)} pessoas: {reading(band.enrolled, band.age)}.
        </p>
        <Ask
          className="mt-1"
          q={`Em ${scope}, ${band.stage}: ${int(band.enrolled)} matrículas para ${int(band.age)} pessoas de ${band.ageLabel}. O que isso muda na minha escola?`}
        >
          Perguntar
        </Ask>
      </div>
      <dl className="flex flex-col justify-center gap-1.5 text-sm">
        {[
          { label: "Pessoas", value: band.age, color: "var(--color-series-1-light)" },
          { label: "Matrículas", value: band.enrolled, color: "var(--color-series-1)" },
        ].map((row) => (
          <div key={row.label} className="grid grid-cols-[5.5rem_minmax(0,1fr)_5rem] items-center gap-2">
            <dt className="text-ink-2">{row.label}</dt>
            <dd className="h-2.5 rounded-r-[4px] bg-sunken">
              <span className="block h-full rounded-r-[4px]" style={{ width: `${(row.value / max) * 100}%`, background: row.color }} />
            </dd>
            <dd className="text-right font-medium text-ink">{int(row.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function LugarView({ school }: { school: School }) {
  const { place, profile } = school;
  return (
    <>
      <PageHeader title="Lugar" headline={`${place.cityLabel}${place.uf ? `, ${place.stateName}` : ""}`} />
      <Lede>
        Censo Escolar de 2024 e idade do Censo Demográfico de 2022, da cidade e do estado que estão na ficha. A ação sai dessa conta, não da média do Brasil.
      </Lede>
      {!place.municipio ? (
        <FixProfile>
          Não achei “{profile.city || "a cidade"}” em {place.uf || "a UF"}. A leitura fica no estado.
        </FixProfile>
      ) : null}

      <Panel
        title="Idade e matrícula"
        footnote={`${cite.censo2024}. ${cite.ibgeMun}. O fundamental oficial é de 6 a 14 anos; a faixa de 5 a 14 inclui um ano a mais. Matrícula acima da idade não é sobra de vaga.`}
      >
        <div className="divide-y divide-line">
          {place.stateBands.map((band) => {
            const city = place.cityBands.find((item) => item.id === band.id);
            return (
              <article key={band.id} className="py-4 first:pt-0 last:pb-0">
                <h3 className="font-semibold text-ink">
                  {band.stage} <span className="font-normal text-ink-3">{band.ageLabel}</span>
                </h3>
                {city ? <BandLine scope={place.cityLabel} band={city} /> : null}
                <BandLine scope={place.stateName} band={band} />
              </article>
            );
          })}
        </div>
      </Panel>

      {place.gaps.length > 0 ? (
        <Panel
          className="mt-6"
          title="Onde o estado ainda tem idade fora da escola"
          description={`${place.gapStage} em ${place.stateName}: os cinco municípios com a maior diferença. A sua cidade fica de fora desta lista.`}
        >
          <ul className="divide-y divide-line">
            {place.gaps.map((gap) => (
              <li key={gap.nome} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                <span className="text-ink">{gap.nome}</span>
                <span className="text-sm text-ink-2">{int(gap.age - gap.enrolled)} a mais na idade</span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {place.actions.length > 0 ? (
        <section className="mt-8" aria-labelledby="lugar-acoes">
          <h2 id="lugar-acoes" className="font-semibold text-ink">
            O que fazer com esta demografia
          </h2>
          <ol className="mt-3 flex flex-col gap-4">
            {place.actions.map((action, index) => (
              <li key={action.title} className="flex gap-4 rounded-card border border-line bg-surface p-5">
                <Rank n={index + 1} />
                <div className="min-w-0">
                  <h3 className="font-serif text-xl leading-snug font-medium text-ink">{action.title}</h3>
                  <p className="mt-2 text-ink">{action.move}</p>
                  <p className="mt-2 text-ink-2">{action.why}</p>
                  <Source>{action.source}</Source>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------
// Ações
// ---------------------------------------------------------------------------

function ActionBody({ action }: { action: Action }) {
  return (
    <>
      <p className="mt-2 text-ink">{action.move}</p>
      <p className="mt-2 text-ink-2">{action.why}</p>
      <Source>{action.source}</Source>
      <Ask className="mt-3" q={`${action.title}. ${action.move}`}>
        Levar ao assistente
      </Ask>
    </>
  );
}

export function AcoesView({ school }: { school: School }) {
  const { profile, place, actions } = school;
  const [lead, ...rest] = actions;
  return (
    <>
      <PageHeader title="Ações" headline="O que fazer neste ano" />
      <Lede>
        {profile.institutionName}
        {place.municipio ? ` em ${place.cityLabel}` : ""}. Estas ações usam a demografia de{" "}
        <Link href="/lugar" className={linkClass}>
          {place.cityLabel}
        </Link>{" "}
        e o anúncio de{" "}
        <Link href="/marketing" className={linkClass}>
          Marketing
        </Link>
        .
      </Lede>
      {!place.municipio ? <FixProfile>A cidade da ficha não bateu com um município. As ações ficam no corte do país.</FixProfile> : null}

      {lead ? (
        <article className="rounded-card border border-line bg-surface p-6">
          <p className="text-sm font-semibold text-brand-strong">A primeira</p>
          <h2 className="mt-1 font-serif text-[1.75rem] leading-[1.15] font-medium text-ink text-balance">{lead.title}</h2>
          <ActionBody action={lead} />
        </article>
      ) : (
        <p className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-10 text-center text-ink-2">
          A ficha ainda não tem o suficiente para sugerir uma ação. Informe etapa, cidade e ocupação.
        </p>
      )}

      {rest.length > 0 ? (
        <ol start={2} className="mt-4 flex flex-col gap-4">
          {rest.map((action, index) => (
            <li key={action.id} className="flex gap-4 rounded-card border border-line bg-surface p-5">
              <Rank n={index + 2} />
              <div className="min-w-0">
                <h2 className="font-serif text-xl leading-snug font-medium text-ink">{action.title}</h2>
                <ActionBody action={action} />
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------
// Marketing
// ---------------------------------------------------------------------------

export function MarketingView({ school }: { school: School }) {
  const { profile, place, plan } = school;
  return (
    <>
      <PageHeader title="Marketing" headline="Como anunciar este ano" />
      <Lede>
        {profile.institutionName}
        {place.municipio ? ` em ${place.cityLabel}` : ""}. O anúncio usa a ação e a demografia desta conta, não um plano à parte.
      </Lede>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-6">
          <Panel title="Para quem">
            <p className="font-serif text-2xl leading-snug font-medium text-ink text-balance">{plan.audience}</p>
            <p className="mt-3 text-ink-2">{plan.audienceWhy}</p>
          </Panel>

          <Panel title="A frase">
            <p className="font-serif text-2xl leading-snug font-medium text-ink text-balance">{plan.say}</p>
            <Ask className="mt-3" q={`Quero anunciar assim: ${plan.say} Isso fecha com o censo da minha cidade?`}>
              Levar ao assistente
            </Ask>
          </Panel>

          <Panel title="Onde">
            <ol className="divide-y divide-line">
              {plan.channels.map((channel, index) => (
                <li key={channel.name} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <Rank n={index + 1} />
                  <div className="min-w-0">
                    <h3 className="font-semibold text-ink">{channel.name}</h3>
                    <p className="mt-1 text-ink">{channel.do}</p>
                    <p className="mt-1 text-ink-2">{channel.why}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel title="A verba">
            <p className="font-serif text-xl leading-snug font-medium text-ink">{plan.spend}</p>
            <p className="mt-2 text-ink-2">{plan.spendWhy}</p>
          </Panel>

          <Panel title="Não entra no anúncio">
            <ul className="divide-y divide-line">
              {plan.never.map((item) => (
                <li key={item} className="py-2 text-ink-2 first:pt-0 last:pb-0">
                  {item}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="O mês fecha em" footnote={plan.source}>
            <p className="text-ink">{plan.measure}</p>
          </Panel>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Ferramentas
// ---------------------------------------------------------------------------

const TOOL_FILTERS: { slug: string; label: string; category?: ToolCategory }[] = [
  { slug: "", label: "Todas" },
  { slug: "atendimento", label: "Atendimento", category: "Atendimento" },
  { slug: "comercial", label: "Comercial", category: "Comercial" },
  { slug: "automacao", label: "Automação", category: "Automação" },
];

export function FerramentasView({ school, categoria }: { school: School; categoria?: string }) {
  const active = TOOL_FILTERS.find((filter) => filter.slug === categoria) ?? TOOL_FILTERS[0];
  const tools = school.tools.filter((tool) => !active.category || tool.category === active.category);

  return (
    <>
      <PageHeader title="Ferramentas" headline="O que usar na operação" />
      <Lede>
        {school.profile.institutionName}. Seis ferramentas no máximo, pelo formato desta escola: atendimento, comercial e automação. Não é ranking pago e não tem preço que a base não tenha.
      </Lede>

      <nav aria-label="Categoria" className="scroll-strip -mx-5 mb-6 px-5">
        <ul className="flex w-max gap-2">
          {TOOL_FILTERS.map((filter) => (
            <li key={filter.label}>
              <Link
                href={filter.slug ? `/ferramentas?categoria=${filter.slug}` : "/ferramentas"}
                scroll={false}
                aria-current={filter === active ? "true" : undefined}
                className={cn(
                  "flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors",
                  filter === active ? "bg-ink text-surface" : "border border-line-strong bg-surface text-ink-2 hover:text-ink",
                )}
              >
                {filter.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tools.length === 0 ? (
        <p className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-10 text-center text-ink-2">
          Nada nesta categoria para o formato da ficha.
        </p>
      ) : (
        <ol className="grid gap-4 lg:grid-cols-2">
          {tools.map((tool) => (
            <li key={tool.id} className="flex flex-col rounded-card border border-line bg-surface p-5">
              <p className="text-sm font-medium text-brand-strong">{tool.category}</p>
              <h2 className="mt-1 font-serif text-xl leading-snug font-medium text-ink">{tool.name}</h2>
              <p className="mt-2 text-ink">{tool.forThis}</p>
              <dl className="mt-3 flex flex-col gap-2 text-sm">
                <div>
                  <dt className="font-medium text-ink">Como usar</dt>
                  <dd className="text-ink-2">{tool.how}</dd>
                </div>
                <div>
                  <dt className="font-medium text-ink">Quando não usar</dt>
                  <dd className="text-ink-2">{tool.notWhen}</dd>
                </div>
              </dl>
              <div className="mt-auto pt-4">
                <Ask q={`Na minha operação, vale usar ${tool.name}? ${tool.forThis}`}>Levar ao assistente</Ask>
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
