import { ChartNoAxesCombined, ListChecks, MapPin, Megaphone, MessageSquareText, Newspaper, Wrench } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/shell/brand";
import { PlanPicker } from "@/components/site/plan-picker";
import { seriesBasica, seriesSuperior } from "@/lib/escola/atlas-data";
import { formatDelta, formatMillions, formatPercent } from "@/lib/format";

const FUNCTIONS = [
  { icon: MessageSquareText, name: "Assistente", text: "Um analista que conhece a ficha da sua escola e responde com o censo, não com achismo." },
  { icon: MapPin, name: "Lugar", text: "Quantas pessoas há em cada idade na sua cidade e quantas já estão matriculadas." },
  { icon: ListChecks, name: "Ações", text: "O que fazer neste ano, em ordem, com o número que sustenta cada passo." },
  { icon: Megaphone, name: "Marketing", text: "Para quem anunciar, o que dizer, onde e com quanta verba." },
  { icon: Wrench, name: "Ferramentas", text: "O que usar no atendimento e no comercial, pelo tamanho da operação." },
  { icon: Newspaper, name: "Feed", text: "As notícias de educação do dia, agrupadas por assunto, com a fonte." },
  { icon: ChartNoAxesCombined, name: "Mercado", text: "Matrícula, qualidade e financiamento do país, com série histórica." },
];

const FACTS = [
  { title: "Uma leitura só", text: "Lugar, ações, marketing e ferramentas saem da mesma ficha. Mudou a ficha, muda tudo junto." },
  { title: "Fonte em cada número", text: "O que é ordem de grandeza não aparece como se fosse a sinopse fechada." },
  { title: "O seu município", text: "Censo Escolar e Censo Demográfico dos 5.570 municípios, não só a média do Brasil." },
];

/** Linha do ensino superior no período, desenhada a partir da série. Ilustra o painel; o valor exato está no texto ao lado. */
function Trend() {
  const values = seriesSuperior.map((row) => row.total);
  const years = seriesSuperior.map((row) => Number(row.ano));
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const span = years[years.length - 1] - years[0] || 1;
  // A série tem anos faltando: cada ponto fica na distância que o ano dele pede.
  const points = values.map((value, index) => `${((years[index] - years[0]) / span) * 300 + 10},${90 - ((value - min) / range) * 70}`);
  return (
    <svg viewBox="0 0 320 100" aria-hidden className="h-28 w-full" fill="none">
      <path d={`M${points.join(" L")} L310,100 L10,100 Z`} fill="var(--color-brand-soft)" />
      <polyline points={points.join(" ")} stroke="var(--color-series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export default function LandingPage() {
  const basica = seriesBasica[seriesBasica.length - 1];
  const basicaBefore = seriesBasica[seriesBasica.length - 2];
  const superior = seriesSuperior[seriesSuperior.length - 1];
  const superiorBefore = seriesSuperior[seriesSuperior.length - 2];
  const stats = [
    { label: `Educação básica, ${basica.ano}`, value: formatMillions(basica.total), note: formatDelta(((basica.total - basicaBefore.total) / basicaBefore.total) * 100) },
    { label: `Ensino superior, ${superior.ano}`, value: formatMillions(superior.total), note: formatDelta(((superior.total - superiorBefore.total) / superiorBefore.total) * 100) },
    { label: "EaD no superior", value: formatPercent((superior.ead / superior.total) * 100), note: "das matrículas" },
  ];

  return (
    <div className="min-h-dvh bg-surface">
      <div className="bg-board text-chalk">
        <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Brand />
          <nav aria-label="Conta" className="flex items-center gap-2">
            <Link href="/entrar" className="flex h-10 items-center rounded-control px-4 text-sm font-semibold text-chalk hover:bg-board-2">
              Entrar
            </Link>
            <Link href="/criar-conta" className="flex h-10 items-center rounded-control bg-giz px-4 text-sm font-semibold text-ink hover:brightness-95">
              Criar conta
            </Link>
          </nav>
        </header>

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-14 pb-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pt-20 lg:pb-28">
          <div>
            <h1 className="font-serif text-[2.75rem] leading-[1.05] font-medium text-balance md:text-6xl">
              O que muda a matrícula da sua escola.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-chalk-2">
              Matrícula, qualidade e financiamento a partir do INEP, do MEC, do FNDE e do IBGE. Para quem decide dentro de uma escola, uma rede ou uma mantenedora.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/criar-conta" className="flex h-12 items-center rounded-control bg-giz px-6 font-semibold text-ink hover:brightness-95">
                Criar conta
              </Link>
              <a href="#planos" className="flex h-12 items-center rounded-control border border-board-line px-6 font-semibold text-chalk hover:bg-board-2">
                Ver planos
              </a>
            </div>
          </div>

          <div className="rounded-card bg-surface p-5 text-ink shadow-pop">
            <dl className="grid grid-cols-3 gap-4">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-xs text-ink-2">{stat.label}</dt>
                  <dd className="mt-1 text-2xl leading-tight font-semibold tracking-tight">{stat.value}</dd>
                  <dd className="text-sm text-ink-3">{stat.note}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-line pt-4">
              <p className="text-sm font-medium text-ink">
                Ensino superior, {seriesSuperior[0].ano} a {superior.ano}
              </p>
              <Trend />
              <p className="text-xs text-ink-3">INEP, Censo Escolar e Censo da Educação Superior.</p>
            </div>
          </div>
        </section>
      </div>

      <main>
        <section className="mx-auto max-w-6xl px-5 py-20" aria-labelledby="funcoes">
          <h2 id="funcoes" className="max-w-2xl font-serif text-[2rem] leading-[1.15] font-medium text-ink text-balance">
            Sete funções, a mesma leitura da sua escola
          </h2>
          <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {FUNCTIONS.map(({ icon: Icon, name, text }) => (
              <li key={name} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand-soft text-brand-strong">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div>
                  <h3 className="font-semibold text-ink">{name}</h3>
                  <p className="mt-1 text-ink-2">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-y border-line bg-paper">
          <ul className="mx-auto grid max-w-6xl gap-px bg-line md:grid-cols-3">
            {FACTS.map((fact) => (
              <li key={fact.title} className="bg-paper px-5 py-10 md:px-8">
                <h3 className="font-semibold text-ink">{fact.title}</h3>
                <p className="mt-2 text-ink-2">{fact.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="planos" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20" aria-labelledby="planos-titulo">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="planos-titulo" className="font-serif text-[2rem] leading-[1.15] font-medium text-ink">
              Um recorte para cada instituição
            </h2>
            <p className="mt-3 text-ink-2">
              A cobrança só começa quando o provedor de pagamento estiver ligado. Até lá, a escolha fica na conta.
            </p>
          </div>
          <div className="mt-10">
            <PlanPicker signedIn={false} />
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-sm text-ink-3">
          <p>Atlas Educação</p>
          <p>Dados oficiais agregados do INEP, MEC, FNDE e IBGE.</p>
        </div>
      </footer>
    </div>
  );
}
