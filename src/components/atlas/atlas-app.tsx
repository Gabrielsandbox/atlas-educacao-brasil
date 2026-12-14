import { useEffect, useState, type ReactNode } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTip } from "@/components/atlas/chart-tip";
import { MinhaEscola } from "@/components/atlas/minha-escola";
import { cite } from "@/lib/fontes";
import { coorteBrasil, searchMunicipios, ufTotals, type Municipio } from "@/lib/territorio";
import {
  bi,
  brl,
  compact,
  financiamento,
  ideb,
  int,
  mi,
  overview,
  profissional,
  sections,
  seriesBasica,
  seriesSuperior,
  type SectionId,
} from "@/lib/atlas-data";

const YEARS = ["2021", "2022", "2023", "2024", "2025"] as const;

const axis = {
  stroke: "var(--color-faint)",
  fontSize: 11,
  fontFamily: "var(--font-mono)",
  tickLine: false,
  axisLine: false,
};

type Tone = "up" | "down" | "flat";

function shift(now: number, prev: number | null) {
  if (prev == null || prev === 0) return { text: "sem ano anterior", tone: "flat" as Tone };
  const pct = ((now - prev) / prev) * 100;
  const sign = pct > 0 ? "+" : "";
  return {
    text: `${sign}${pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% vs ano anterior`,
    tone: (pct > 0 ? "up" : pct < 0 ? "down" : "flat") as Tone,
  };
}

function at<T extends { ano: string }>(series: T[], year: string) {
  return series.find((row) => row.ano === year) ?? null;
}

function before<T extends { ano: string }>(series: T[], year: string) {
  const i = series.findIndex((row) => row.ano === year);
  return i > 0 ? series[i - 1] : null;
}

export function AtlasApp() {
  const [section, setSection] = useState<SectionId>("panorama");
  const [year, setYear] = useState<string>("2025");
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);
  const meta = sections.find((item) => item.id === section)!;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
        <div className="mb-5 flex gap-1 overflow-x-auto" role="group" aria-label="Recorte do mercado">
          {sections.map((item) => {
            const on = item.id === section;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={
                  "min-h-11 shrink-0 rounded-full px-3 text-sm " +
                  (on ? "bg-raised text-fg" : "text-muted hover:text-fg")
                }
                aria-current={on ? "page" : undefined}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div key={section} className="enter-fade">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="font-mono text-xs text-faint">Atlas / {meta.label}</p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">{headline(section)}</h1>
                <p className="mt-2 text-sm leading-relaxed text-muted">{lede(section)}</p>
              </div>
              {(section === "panorama" || section === "basica" || section === "superior") && (
                <Chips label="Ano" value={year} options={[...YEARS]} onChange={setYear} />
              )}
            </div>

            {section === "escola" && <MinhaEscola />}
            {section === "panorama" && <Panorama ready={ready} year={year} />}
            {section === "basica" && <Basica ready={ready} year={year} />}
            {section === "superior" && <Superior ready={ready} year={year} />}
            {section === "profissional" && <Profissional ready={ready} />}
            {section === "qualidade" && <Qualidade ready={ready} />}
            {section === "financiamento" && <Financiamento />}
            {section === "territorio" && <Territorio />}
          </div>
        </main>
  );
}

function headline(section: SectionId) {
  switch (section) {
    case "escola":
      return "A sua escola, ao lado do município.";
    case "panorama":
      return "A base encolhe. O superior bate recorde.";
    case "basica":
      return "Queda de matrícula, não de cobertura.";
    case "superior":
      return "O produto que cresce é a distância.";
    case "profissional":
      return "De 1,89 para 3,19 milhões em cinco anos.";
    case "qualidade":
      return "Anos iniciais passaram a meta. O médio, não.";
    case "financiamento":
      return "R$ 325,5 bilhões estimados para a básica pública.";
    case "territorio":
      return "A matrícula de cada município, somada escola por escola.";
  }
}

function lede(section: SectionId) {
  switch (section) {
    case "escola":
      return "O que você informou na ficha, cruzado com o Censo Escolar 2024 e a idade do Censo Demográfico 2022.";
    case "panorama":
      return "Menos crianças na idade escolar e um ensino superior que cresce quase todo na rede privada, agora majoritariamente a distância.";
    case "basica":
      return "O estoque acompanha a coorte etária. Tempo integral é o que ainda expande dentro da rede.";
    case "superior":
      return "Recorde da série. Pela primeira vez o EaD é a maioria, e a rede privada explica quase todo o avanço.";
    case "profissional":
      return "A oferta pública de educação profissional ainda é, sobretudo, estadual. A rede federal é o recorte da Plataforma Nilo Peçanha.";
    case "qualidade":
      return "Maior avanço acumulado em duas décadas, e ainda desigual entre etapas.";
    case "financiamento":
      return "A complementação da União em 2025 foi estimada em R$ 56,5 bilhões, em VAAF, VAAT e VAAR.";
    case "territorio":
      return "5.570 municípios. O total do país fecha com o microdado de 2024.";
  }
}

function Panorama({ ready, year }: { ready: boolean; year: string }) {
  const row = at(seriesBasica, year) ?? seriesBasica[seriesBasica.length - 1];
  const prev = before(seriesBasica, row.ano);
  const sup = at(seriesSuperior, year);
  const supPrev = sup ? before(seriesSuperior, sup.ano) : null;
  const basicaDelta = shift(row.total, prev?.total ?? null);
  const supDelta = sup ? shift(sup.total, supPrev?.total ?? null) : { text: "sem corte neste ano", tone: "flat" as Tone };
  const [seriesKey, setSeriesKey] = useState<"total" | "ead" | "presencial">("total");

  return (
    <div className="space-y-4">
      <Summary
        cite={`${cite.censoSerie} · ${cite.superior} · ${cite.ideb}`}
        items={[
          {
            label: "Educação básica",
            value: mi(row.total),
            delta: basicaDelta.text,
            tone: basicaDelta.tone,
            spark: seriesBasica.map((item) => item.total),
          },
          {
            label: "Ensino superior",
            value: sup ? mi(sup.total) : "—",
            delta: supDelta.text,
            tone: supDelta.tone,
            spark: seriesSuperior.map((item) => item.total),
          },
          {
            label: "EaD no superior",
            value: sup ? `${((sup.ead / sup.total) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—",
            delta: sup ? mi(sup.ead, 2) : "série a partir de 2015",
            tone: "flat",
          },
          {
            label: "IDEB anos iniciais",
            value: year === "2025" ? "6,3" : year === "2023" ? "6,0" : "—",
            delta: year === "2025" ? "meta 6,0" : "divulgação 2023 e 2025",
            tone: year === "2025" ? "up" : "flat",
          },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-5">
        <Frame
          className="lg:col-span-3"
          title="Ensino superior ao longo da série"
          subtitle="Total, EaD e presencial. Eixo em milhões."
          source={cite.superior}
          extra={
            <Chips
              label="Série"
              value={seriesKey}
              options={["total", "ead", "presencial"]}
              labels={{ total: "Total", ead: "EaD", presencial: "Presencial" }}
              onChange={setSeriesKey}
            />
          }
        >
          {ready ? (
            <ChartBox>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={seriesSuperior} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fillAccent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--color-line)" vertical={false} />
                  <XAxis dataKey="ano" {...axis} />
                  <YAxis {...axis} width={36} tickFormatter={(v) => `${Math.round(Number(v) / 1e6)}`} />
                  <Tooltip content={<ChartTip />} />
                  <Area
                    type="monotone"
                    dataKey={seriesKey}
                    name={seriesKey === "ead" ? "EaD" : seriesKey === "presencial" ? "Presencial" : "Total"}
                    stroke="var(--color-accent)"
                    fill="url(#fillAccent)"
                    strokeWidth={2}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartBox>
          ) : (
            <ChartBox>
              <div className="h-full rounded-md bg-raised" />
            </ChartBox>
          )}
        </Frame>
        <Frame className="lg:col-span-2" title="Leitura" subtitle="Três fatos do corte vigente." source="síntese">
          <ol className="space-y-4">
            <Read n="01" text="A educação básica perdeu cerca de 1,07 milhão de matrículas entre 2024 e 2025. A leitura principal é demográfica." />
            <Read n="02" text="No superior, o EaD chegou a 51,3% das matrículas em 2025. A rede privada concentra 80,5% do estoque." />
            <Read n="03" text="O FUNDEB de abertura foi estimado em R$ 325,5 bilhões, com R$ 56,5 bilhões de complementação da União." />
          </ol>
          <Note>Fontes: Censo Escolar, Censo da Educação Superior e portaria de estimativa do FUNDEB. Anos anteriores a 2023 no superior são reconstrução das notas estatísticas.</Note>
        </Frame>
      </div>
    </div>
  );
}

function Basica({ ready, year }: { ready: boolean; year: string }) {
  const row = at(seriesBasica, year) ?? seriesBasica[seriesBasica.length - 1];
  const prev = before(seriesBasica, row.ano);
  const total = shift(row.total, prev?.total ?? null);
  const pub = shift(row.publica, prev?.publica ?? null);
  return (
    <div className="space-y-4">
      <Summary
        cite={year === "2024" ? cite.censo2024 : cite.censoSerie}
        items={[
          { label: `Total ${row.ano}`, value: mi(row.total, 2), delta: total.text, tone: total.tone, spark: seriesBasica.map((item) => item.total) },
          { label: "Rede pública", value: mi(row.publica, 2), delta: pub.text, tone: pub.tone },
          { label: "Rede privada", value: mi(row.privada, 2), delta: `${((row.privada / row.total) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% do estoque`, tone: "flat" },
          { label: "Escolas", value: year === "2025" ? int(overview.escolas) : "—", delta: "cadastro do censo 2025", tone: "flat" },
        ]}
      />
      <Frame title="Matrículas por rede" subtitle="Pública, privada e total. Eixo em milhões." source={cite.censoSerie}>
        {ready ? (
          <ChartBox>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={seriesBasica} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-line)" vertical={false} />
                <XAxis dataKey="ano" {...axis} />
                <YAxis {...axis} width={36} tickFormatter={(v) => `${Math.round(Number(v) / 1e6)}`} />
                <Tooltip content={<ChartTip />} />
                <Line type="monotone" dataKey="total" name="Total" stroke="var(--color-fg)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="publica" name="Pública" stroke="var(--color-accent)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="privada" name="Privada" stroke="var(--color-accent-deep)" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartBox>
        ) : (
          <ChartBox>
            <div className="h-full rounded-md bg-raised" />
          </ChartBox>
        )}
        <LegendRow items={["Total", "Pública", "Privada"]} />
        <Note>Tempo integral já passa de um quarto das matrículas. O ensino médio público concentra a queda.</Note>
      </Frame>
      <Frame
        title="Matrícula e pessoas de 0 a 17"
        subtitle="A coorte é a PNAD, pesquisa amostral. A matrícula inclui a EJA. Não é taxa de atendimento."
        source={cite.pnad}
      >
        {ready ? (
          <ChartBox>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={seriesBasica.map((item) => {
                  const cohort = coorteBrasil().find((row) => row.ano === item.ano);
                  return { ano: item.ano, matricula: item.total, coorte: cohort?.coorte ?? null };
                })}
                margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
              >
                <CartesianGrid stroke="var(--color-line)" vertical={false} />
                <XAxis dataKey="ano" {...axis} />
                <YAxis {...axis} width={36} tickFormatter={(v) => `${Math.round(Number(v) / 1e6)}`} />
                <Tooltip content={<ChartTip />} />
                <Line type="monotone" dataKey="matricula" name="Matrícula" stroke="var(--color-accent)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="coorte" name="0 a 17 anos" stroke="var(--color-fg)" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartBox>
        ) : (
          <ChartBox>
            <div className="h-full rounded-md bg-raised" />
          </ChartBox>
        )}
        <Note>{`${cite.censoSerie}. ${cite.pnad}.`}</Note>
      </Frame>
    </div>
  );
}

function Superior({ ready, year }: { ready: boolean; year: string }) {
  const row = at(seriesSuperior, year);
  const prev = row ? before(seriesSuperior, row.ano) : null;
  const total = row ? shift(row.total, prev?.total ?? null) : { text: "sem corte neste ano", tone: "flat" as Tone };
  const mix = [
    { name: "Privada", value: 80.5 },
    { name: "Pública", value: 19.5 },
  ];
  return (
    <div className="space-y-4">
      <Summary
        cite={cite.superior}
        items={[
          { label: "Total", value: row ? mi(row.total, 2) : "—", delta: total.text, tone: total.tone, spark: seriesSuperior.map((item) => item.total) },
          { label: "EaD", value: row ? mi(row.ead, 2) : "—", delta: row ? `${((row.ead / row.total) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% das matrículas` : "—", tone: "flat" },
          { label: "Presencial", value: row ? mi(row.presencial, 2) : "—", delta: "voltou a crescer em 2025", tone: "flat" },
          { label: "Rede privada", value: year === "2025" ? "80,5%" : "—", delta: "corte divulgado para 2025", tone: "flat" },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-5">
        <Frame className="lg:col-span-3" title="Composição da matrícula" subtitle="Presencial na base, EaD por cima. Eixo em milhões." source={cite.superior}>
          {ready ? (
            <ChartBox>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={seriesSuperior} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="var(--color-line)" vertical={false} />
                  <XAxis dataKey="ano" {...axis} />
                  <YAxis {...axis} width={36} tickFormatter={(v) => `${Math.round(Number(v) / 1e6)}`} />
                  <Tooltip content={<ChartTip />} />
                  <Bar dataKey="presencial" name="Presencial" stackId="m" fill="var(--color-accent-deep)" />
                  <Bar dataKey="ead" name="EaD" stackId="m" fill="var(--color-accent)" radius={[3, 3, 0, 0]} />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartBox>
          ) : (
            <ChartBox>
              <div className="h-full rounded-md bg-raised" />
            </ChartBox>
          )}
          <LegendRow items={["Presencial", "EaD"]} />
        </Frame>
        <Frame className="lg:col-span-2" title="Quem detém a matrícula" subtitle="Participação no estoque de 2025." source={cite.superior}>
          {ready ? (
            <div className="mx-auto h-40 w-full max-w-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={mix} dataKey="value" nameKey="name" innerRadius={46} outerRadius={68} stroke="none">
                    <Cell fill="var(--color-accent)" />
                    <Cell fill="var(--color-raised)" />
                  </Pie>
                  <Tooltip content={<ChartTip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mx-auto h-40 max-w-52 rounded-full bg-raised" />
          )}
          <dl className="space-y-3">
            <Row k="Privada" v="80,5%" />
            <Row k="Pública" v="19,5%" />
            <Row k="Instituições" v={int(overview.ies)} />
          </dl>
          <Note>Semipresencial estreou com cerca de 51 mil matrículas. Ingressantes em 2025: 5,18 milhões.</Note>
        </Frame>
      </div>
    </div>
  );
}

function Profissional({ ready }: { ready: boolean }) {
  const redes = [
    { name: "Estadual", value: profissional.estadual },
    { name: "Federal", value: profissional.federal },
    { name: "Municipal", value: profissional.municipal },
  ];
  return (
    <div className="space-y-4">
      <Summary
        cite={cite.censo2025}
        items={[
          { label: "Matrículas 2025", value: mi(profissional.total, 2), delta: "+68,4% desde 2021", tone: "up" },
          { label: "Integração com o médio", value: "20,1%", delta: "dobrou na rede pública", tone: "up" },
          { label: "Rede federal", value: "15,4%", delta: "Institutos e Cefets", tone: "flat" },
          { label: "Base 2021", value: mi(profissional.base2021, 2), delta: "ponto de partida da série", tone: "flat" },
        ]}
      />
      <Frame title="Oferta pública, por rede" subtitle="Participação percentual no estoque público." source={cite.censo2025}>
        {ready ? (
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={redes} layout="vertical" margin={{ top: 0, right: 8, left: 4, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-line)" horizontal={false} />
                <XAxis type="number" {...axis} unit="%" />
                <YAxis type="category" dataKey="name" {...axis} width={84} />
                <Tooltip content={<ChartTip />} />
                <Bar dataKey="value" name="Participação" fill="var(--color-accent)" radius={[0, 3, 3, 0]} barSize={16} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-52 rounded-md bg-raised" />
        )}
        <Note>A Plataforma Nilo Peçanha acompanha eficiência, evasão e renda na Rede Federal. O total nacional vem do Censo.</Note>
      </Frame>
    </div>
  );
}

function Qualidade({ ready }: { ready: boolean }) {
  return (
    <div className="space-y-4">
      <Summary
        cite={cite.ideb}
        items={[
          { label: "Anos iniciais", value: "6,3", delta: "meta 6,0", tone: "up" },
          { label: "Anos finais", value: "5,3", delta: "meta 5,5", tone: "down" },
          { label: "Ensino médio", value: "4,5", delta: "meta 5,2", tone: "down" },
          { label: "Pública, anos iniciais", value: "6,1", delta: "abaixo do total", tone: "flat" },
        ]}
      />
      <Frame title="Nota e meta, por etapa" subtitle="Escala de 0 a 10. Losango marca a meta." source={cite.ideb}>
        {ready ? (
          <ChartBox>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={ideb} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-line)" vertical={false} />
                <XAxis dataKey="etapa" {...axis} />
                <YAxis {...axis} domain={[0, 10]} width={28} />
                <Tooltip content={<ChartTip money />} />
                <Bar dataKey="y2023" name="2023" fill="var(--color-accent-deep)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="y2025" name="2025" fill="var(--color-accent)" radius={[3, 3, 0, 0]} />
                <Line type="monotone" dataKey="meta" name="Meta" stroke="var(--color-fg)" strokeWidth={1.5} dot={{ r: 3, fill: "var(--color-fg)" }} />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartBox>
        ) : (
          <ChartBox>
            <div className="h-full rounded-md bg-raised" />
          </ChartBox>
        )}
        <LegendRow items={["2023", "2025", "Meta"]} />
        <Note>Paraná e Ceará lideram várias etapas. A meta dos anos iniciais foi a única superada no agregado nacional.</Note>
      </Frame>
    </div>
  );
}

function Financiamento() {
  const entes = financiamento.receita - financiamento.uniao;
  return (
    <div className="space-y-4">
      <Summary
        cite={cite.fundeb}
        items={[
          { label: "Receita FUNDEB", value: bi(financiamento.receita), delta: "estimativa de abertura", tone: "flat" },
          { label: "União", value: bi(financiamento.uniao), delta: "VAAF, VAAT e VAAR", tone: "flat" },
          { label: "VAAF mínimo", value: brl(financiamento.vaaf), delta: `VAAT ${brl(financiamento.vaat)}`, tone: "flat" },
          { label: "PROUNI", value: compact(financiamento.prouni), delta: `FIES ${compact(financiamento.fies)}`, tone: "flat" },
        ]}
      />
      <Frame title="De onde vem o fundo" subtitle="Estimativa de abertura, não o fechamento auditado." source={cite.fundeb}>
        <div className="space-y-4">
          <Share label="Entes federados" value={entes} total={financiamento.receita} />
          <Share label="Complementação da União" value={financiamento.uniao} total={financiamento.receita} />
        </div>
        <Note>Repasses mensais estão no FNDE e no Tesouro Transparente. FIES e PROUNI são ordens de grandeza de matrículas, não execução financeira.</Note>
      </Frame>
    </div>
  );
}

function Territorio() {
  const [uf, setUf] = useState("SP");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Municipio | null>(null);
  const ranking = ufTotals();
  const found = searchMunicipios(query, uf);
  const max = ranking[0]?.mat || 1;

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-line bg-surface p-4 md:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="text-muted">UF</span>
            <select
              value={uf}
              onChange={(event) => {
                setUf(event.target.value);
                setPicked(null);
              }}
              className="mt-1.5 block min-h-11 rounded-md border border-line bg-bg px-3"
            >
              {ranking.map((row) => (
                <option key={row.uf} value={row.uf}>
                  {row.uf}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-64 flex-1 text-sm">
            <span className="text-muted">Município</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nome do município"
              className="mt-1.5 min-h-11 w-full rounded-md border border-line bg-bg px-3 outline-none focus:border-accent"
            />
          </label>
        </div>
        <p className="mt-3 font-mono text-xs text-faint">{cite.censo2024}</p>
        {query.trim().length >= 2 ? (
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {found.length === 0 ? (
              <li className="py-3 text-sm text-muted">Nenhum município com esse nome nesta UF.</li>
            ) : (
              found.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => setPicked(row)}
                    className="flex min-h-11 w-full items-center justify-between text-left text-sm"
                  >
                    <span>{row.nome}</span>
                    <span className="font-mono text-xs text-muted">{int(row.mat)}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}
        {picked ? (
          <dl className="mt-4 grid gap-3 sm:grid-cols-4">
            <Mini k="Matrículas" v={int(picked.mat)} />
            <Mini k="Pública" v={int(picked.pub)} />
            <Mini k="Privada" v={int(picked.priv)} />
            <Mini k="0 a 17, 2022" v={int((picked.p04 ?? 0) + (picked.p59 ?? 0) + (picked.p1014 ?? 0) + (picked.p1517 ?? 0))} />
          </dl>
        ) : null}
        {picked ? <p className="mt-3 font-mono text-xs text-faint">{cite.ibgeMun}</p> : null}
      </section>
      <Frame title="Matrículas por UF" subtitle="Soma das escolas do microdado. Não é estimativa." source={cite.censo2024}>
        <ol>
          {ranking.map((row, index) => (
            <li key={row.uf} className="grid grid-cols-[2rem_3rem_1fr_6rem] items-center gap-3 border-b border-line py-2.5 last:border-0">
              <span className="font-mono text-xs text-faint">{index + 1}</span>
              <span className="font-mono text-sm">{row.uf}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-raised">
                <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(4, (row.mat / max) * 100)}%` }} />
              </span>
              <span className="text-right font-mono text-xs tabular-nums">{int(row.mat)}</span>
            </li>
          ))}
        </ol>
      </Frame>
    </div>
  );
}

function Mini({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs text-faint">{k}</dt>
      <dd className="mt-1 font-mono text-lg tabular-nums">{v}</dd>
    </div>
  );
}

function Summary({
  items,
  cite: citation,
}: {
  items: { label: string; value: string; delta: string; tone: Tone; spark?: number[] }[];
  cite?: string;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <h2 className="text-sm font-medium">Resumo</h2>
        <p className="font-mono text-xs text-faint">corte selecionado</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4">
        {items.map((item, index) => (
          <article
            key={item.label}
            className={
              "px-4 py-4 " +
              (index % 2 === 1 ? "border-l border-line " : "") +
              (index >= 2 ? "border-t border-line md:border-t-0 " : "") +
              (index > 0 ? "md:border-l md:border-line" : "")
            }
          >
            <p className="text-xs text-faint">{item.label}</p>
            <div className="mt-1.5 flex items-end justify-between gap-2">
              <p className="font-mono text-2xl text-fg tabular-nums">{item.value}</p>
              {item.spark ? <Spark values={item.spark} /> : null}
            </div>
            <p
              className={
                "mt-1 text-xs " +
                (item.tone === "up" ? "text-positive" : item.tone === "down" ? "text-negative" : "text-faint")
              }
            >
              {item.delta}
            </p>
          </article>
        ))}
      </div>
      {citation ? <p className="border-t border-line px-4 py-2 font-mono text-xs text-faint">{citation}</p> : null}
    </section>
  );
}

function Spark({ values }: { values: number[] }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const w = 72;
  const h = 22;
  const d = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * w;
      const y = h - ((value - min) / (max - min || 1)) * (h - 2) - 1;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mb-1 h-5 w-16 text-accent" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function Chips<T extends string>({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: T;
  options: T[];
  labels?: Record<string, string>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label={label}>
      {options.map((option) => {
        const on = option === value;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-pressed={on}
            className={
              "min-h-11 rounded-md border px-3 text-sm " +
              (on ? "border-line bg-raised text-fg" : "border-transparent text-muted hover:text-fg")
            }
          >
            {labels?.[option] ?? option}
          </button>
        );
      })}
    </div>
  );
}

function Frame({
  title,
  subtitle,
  source,
  extra,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  source: string;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"rounded-lg border border-line bg-surface p-4 md:p-5 " + (className ?? "")}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium">{title}</h2>
          {subtitle ? <p className="mt-1 text-xs text-faint">{subtitle}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {extra}
          <p className="font-mono text-xs text-faint">{source}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function ChartBox({ children }: { children: ReactNode }) {
  return <div className="h-56 w-full md:h-72">{children}</div>;
}

function Read({ n, text }: { n: string; text: string }) {
  return (
    <li className="flex gap-3">
      <span className="font-mono text-xs text-accent">{n}</span>
      <p className="text-sm leading-relaxed text-fg">{text}</p>
    </li>
  );
}

function Note({ children }: { children: string }) {
  return <p className="mt-3 text-xs leading-5 text-faint">{children}</p>;
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <dt className="text-muted">{k}</dt>
      <dd className="font-mono text-fg tabular-nums">{v}</dd>
    </div>
  );
}

function Share({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = (value / total) * 100;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="font-mono text-muted tabular-nums">
          {bi(value)} · {pct.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-raised">
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function LegendRow({ items }: { items: string[] }) {
  const tones = ["bg-fg", "bg-accent", "bg-accent-deep"];
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
      {items.map((item, index) => (
        <li key={item} className="flex items-center gap-1.5 text-xs text-muted">
          <span className={"size-2 rounded-full " + tones[index % tones.length]} />
          {item}
        </li>
      ))}
    </ul>
  );
}
