import { ArrowUp, ChartNoAxesCombined, ListChecks, MapPin, Megaphone, MessageSquareText, Newspaper, Wrench } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/shell/brand";
import { PlanPicker } from "@/components/site/plan-picker";
import { buildSchool } from "@/lib/data/school";
import { emptyProfile, type Profile } from "@/lib/escola/account";
import { int, seriesBasica } from "@/lib/escola/atlas-data";
import { spineLine } from "@/lib/escola/lugar";
import { emptyMemory } from "@/lib/escola/memory";
import { ufTotals } from "@/lib/escola/territorio";
import { formatMillions } from "@/lib/format";

/**
 * A escola de exemplo da landing. Os dados da ficha são inventados e ficam
 * identificados como exemplo; os números da cidade são os do censo.
 */
const EXAMPLE: Profile = {
  ...emptyProfile,
  segment: "escola",
  institutionName: "Colégio Exemplo",
  teachingLevel: "fundamental",
  roleTitle: "direcao",
  city: "Caruaru",
  state: "PE",
  dependence: "privada",
  courses: "fundamental 1 e 2",
  shifts: "manha,tarde",
  enrollment: "420",
  occupancy: "68%",
};

const STEPS = [
  { title: "Preencha a ficha", text: "Segmento, etapa e cidade. Dois minutos. Matrícula, mensalidade e ocupação são opcionais e deixam a leitura mais precisa." },
  { title: "Receba a leitura", text: "A matricula.tech cruza a ficha com o censo do seu município e devolve o lugar, as ações do ano, o plano de anúncio e as ferramentas." },
  { title: "Pergunte ao analista", text: "Ele já leu a ficha e a leitura. O que você contar sobre a escola fica na memória e muda a próxima resposta." },
];

const FUNCTIONS = [
  { icon: MessageSquareText, name: "Assistente", text: "Um analista que conhece a ficha da sua escola e responde com o censo, não com achismo." },
  { icon: MapPin, name: "Lugar", text: "Quantas pessoas há em cada idade na sua cidade e quantas já estão matriculadas." },
  { icon: ListChecks, name: "Ações", text: "O que fazer neste ano, em ordem, com o número que sustenta cada passo." },
  { icon: Megaphone, name: "Marketing", text: "Para quem anunciar, o que dizer, onde e com quanta verba." },
  { icon: Wrench, name: "Ferramentas", text: "O que usar no atendimento e no comercial, pelo tamanho da operação." },
  { icon: Newspaper, name: "Feed", text: "As notícias de educação do dia, agrupadas por assunto, com a fonte." },
  { icon: ChartNoAxesCombined, name: "Mercado", text: "Matrícula, qualidade e financiamento do país, com série histórica." },
];

/** O produto em miniatura, com a leitura real de uma cidade. É ilustração: fica fora da leitura de tela. */
function ProductPreview() {
  const school = buildSchool(EXAMPLE, emptyMemory);
  const lead = school.actions[0];
  return (
    <figure className="rise mx-auto max-w-5xl [animation-delay:240ms]">
      <div aria-hidden className="overflow-hidden rounded-2xl border border-line bg-surface text-left text-ink shadow-pop">
        <div className="border-b border-line bg-paper px-6 py-3 text-sm text-ink-2">
          <span className="font-medium text-ink">{EXAMPLE.institutionName}.</span> {spineLine(school.place)}
        </div>
        <div className="grid gap-px bg-line lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div className="bg-surface p-6">
            <p className="text-sm font-semibold text-brand-strong">Lugar</p>
            <p className="mt-1 font-serif text-2xl leading-tight font-medium">
              {school.place.cityLabel}, {school.place.stateName}
            </p>
            <div className="mt-5 flex flex-col gap-4">
              {school.place.cityBands.map((band) => {
                const max = Math.max(band.age, band.enrolled, 1);
                return (
                  <div key={band.id}>
                    <p className="text-sm font-medium">
                      {band.stage} <span className="font-normal text-ink-3">{band.ageLabel}</span>
                    </p>
                    <div className="mt-1.5 grid grid-cols-[5.5rem_minmax(0,1fr)_4rem] items-center gap-x-2 gap-y-1 text-sm">
                      <span className="text-ink-2">Pessoas</span>
                      <span className="h-2.5 rounded-r-[4px] bg-sunken">
                        <span className="block h-full rounded-r-[4px] bg-series-1-light" style={{ width: `${(band.age / max) * 100}%` }} />
                      </span>
                      <span className="text-right font-medium">{int(band.age)}</span>
                      <span className="text-ink-2">Matrículas</span>
                      <span className="h-2.5 rounded-r-[4px] bg-sunken">
                        <span className="block h-full rounded-r-[4px] bg-series-1" style={{ width: `${(band.enrolled / max) * 100}%` }} />
                      </span>
                      <span className="text-right font-medium">{int(band.enrolled)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col bg-surface p-6">
            <p className="text-sm font-semibold text-brand-strong">A primeira ação deste ano</p>
            <p className="mt-1 font-serif text-2xl leading-tight font-medium text-balance">{lead.title}</p>
            <p className="mt-3 text-ink">{lead.move}</p>
            <p className="mt-2 text-sm text-ink-2">{lead.why}</p>
            <div className="mt-auto pt-6">
              <div className="flex items-center gap-2 rounded-2xl border border-line-strong py-1.5 pr-1.5 pl-4">
                <span className="flex-1 truncate text-[15px] text-ink-3">Vale abrir o integral no ano que vem?</span>
                <span className="flex size-9 items-center justify-center rounded-full bg-brand text-white">
                  <ArrowUp className="size-4" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mx-auto mt-4 max-w-3xl text-center text-sm text-ink-3">
        Exemplo: a leitura de uma escola de ensino fundamental em Caruaru (PE). A ficha é fictícia; os números da cidade são do Censo Escolar 2024 e do Censo Demográfico 2022.
      </figcaption>
    </figure>
  );
}

export default function LandingPage() {
  const states = ufTotals();
  const enrollment = states.reduce((sum, state) => sum + state.mat, 0);
  const coverage = [
    { value: "5.570", label: "municípios com matrícula e idade" },
    { value: formatMillions(enrollment), label: "matrículas no Censo Escolar 2024" },
    { value: `${seriesBasica[0].ano}–${seriesBasica[seriesBasica.length - 1].ano}`, label: "série nacional da educação básica" },
    { value: String(states.length), label: "estados, com rede e tempo integral" },
  ];

  return (
    <div className="min-h-dvh bg-surface">
      <div className="bg-board text-chalk">
        <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Brand />
          <nav aria-label="Conta" className="flex items-center gap-2">
            <Link href="/entrar" className="flex h-10 items-center rounded-control px-4 text-sm font-semibold text-chalk transition-colors hover:bg-board-2">
              Entrar
            </Link>
            <Link href="/criar-conta" className="flex h-10 items-center rounded-control bg-giz px-4 text-sm font-semibold text-ink transition hover:brightness-95">
              Criar conta
            </Link>
          </nav>
        </header>

        <section className="px-5 pt-16 text-center lg:pt-24">
          <h1 className="rise mx-auto max-w-4xl font-serif text-[2.75rem] leading-[1.04] font-medium text-balance md:text-[4.5rem]">
            O que muda a matrícula da sua escola.
          </h1>
          <p className="rise mx-auto mt-6 max-w-2xl text-lg text-chalk-2 [animation-delay:80ms]">
            O hub de tecnologia para quem trabalha com matrículas no Brasil. O censo do seu município, as notícias do dia e um analista que conhece a ficha da instituição.
          </p>
          <div className="rise mt-8 flex flex-wrap justify-center gap-3 [animation-delay:160ms]">
            <Link href="/criar-conta" className="flex h-12 items-center rounded-control bg-giz px-6 font-semibold text-ink transition hover:brightness-95">
              Criar conta
            </Link>
            <a href="#planos" className="flex h-12 items-center rounded-control border border-board-line px-6 font-semibold text-chalk transition-colors hover:bg-board-2">
              Ver planos
            </a>
          </div>
        </section>

        {/* O painel desce do verde para o branco: metade do fundo desta faixa já é a cor da seção seguinte. */}
        <div className="mt-14 bg-[linear-gradient(to_bottom,var(--color-board)_55%,var(--color-surface)_55%)] px-5 pb-4">
          <ProductPreview />
        </div>
      </div>

      <main>
        <section aria-label="Cobertura dos dados" className="mx-auto max-w-6xl px-5 pt-16">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-8 border-y border-line py-10 lg:grid-cols-4">
            {coverage.map((item) => (
              <div key={item.label}>
                <dd className="font-serif text-[2.5rem] leading-none font-medium text-ink">{item.value}</dd>
                <dt className="mt-2 text-ink-2">{item.label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20" aria-labelledby="como-funciona">
          <h2 id="como-funciona" className="max-w-2xl font-serif text-[2.25rem] leading-[1.12] font-medium text-ink text-balance">
            Da ficha à decisão, em três passos
          </h2>
          <ol className="mt-10 grid gap-8 lg:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t-2 border-brand pt-5">
                <p className="font-serif text-2xl font-medium text-brand-strong">{index + 1}</p>
                <h3 className="mt-2 text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-ink-2">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y border-line bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="max-w-2xl font-serif text-[2.25rem] leading-[1.12] font-medium text-ink text-balance">
              Sete funções, a mesma leitura da sua escola
            </h2>
            <p className="mt-3 max-w-2xl text-ink-2">Mudou a ficha, muda tudo junto. Cada número diz se é da cidade, do estado ou do Brasil, e de onde veio.</p>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {FUNCTIONS.map(({ icon: Icon, name, text }) => (
                <li key={name} className="flex gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-surface text-brand-strong shadow-card">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-ink">{name}</h3>
                    <p className="mt-1 text-ink-2">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="planos" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20" aria-labelledby="planos-titulo">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="planos-titulo" className="font-serif text-[2.25rem] leading-[1.12] font-medium text-ink">
              Um recorte para cada instituição
            </h2>
            <p className="mt-3 text-ink-2">A cobrança só começa quando o provedor de pagamento estiver ligado. Até lá, a escolha fica na conta.</p>
          </div>
          <div className="mt-10">
            <PlanPicker signedIn={false} />
          </div>
        </section>

        <section className="bg-board text-chalk">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-14">
            <h2 className="max-w-xl font-serif text-[2rem] leading-[1.12] font-medium text-balance">Veja a leitura da sua cidade antes da próxima matrícula.</h2>
            <Link href="/criar-conta" className="flex h-12 items-center rounded-control bg-giz px-6 font-semibold text-ink transition hover:brightness-95">
              Criar conta
            </Link>
          </div>
        </section>
      </main>

      <footer>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-sm text-ink-3">
          <p>matricula.tech</p>
          <p>Dados oficiais agregados do INEP, MEC, FNDE e IBGE.</p>
        </div>
      </footer>
    </div>
  );
}
