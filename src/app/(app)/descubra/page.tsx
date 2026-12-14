import { ArrowRight, ArrowUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Ask } from "@/components/escola/ask";
import { Briefing } from "@/components/feed/briefing";
import { LeadStory, StoryGrid, StoryGridSkeleton } from "@/components/feed/story-card";
import { KpiStrip, KpiStripSkeleton } from "@/components/market/kpi-strip";
import { Panorama } from "@/components/market/sections/panorama";
import { StateMap } from "@/components/market/state-map";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { PAGE_SIZE, TOPICS, getLastFeedRun, getStories, isTopic } from "@/lib/data/feed";
import { getSchool, requireSchool } from "@/lib/data/school";
import { int } from "@/lib/escola/atlas-data";
import { spineLine } from "@/lib/escola/lugar";
import { formatPercent, formatRelative } from "@/lib/format";
import { SECTIONS } from "@/lib/market/sections";

// Descubra junta o que eram três telas: a leitura do dia (Hoje), o mercado
// (com o mapa por estado) e as notícias (Feed). Os recortes do mercado
// continuam em /mercado/*, como aprofundamento.

export const metadata: Metadata = { title: "Descubra" };

type Props = PageProps<"/descubra">;

const TIME_ZONE = "America/Sao_Paulo";

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function greeting(now: Date): string {
  const hour = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hour12: false, timeZone: TIME_ZONE }).format(now));
  return hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
}

/** A leitura do dia: a frase do lugar, a pergunta ao analista e os números da escola na cidade. */
async function Reading() {
  const [user, school] = await Promise.all([getCurrentUser(), requireSchool()]);
  const { profile, municipio, place, actions } = school;
  const now = new Date();
  const date = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: TIME_ZONE }).format(now);
  const today = date.charAt(0).toUpperCase() + date.slice(1);
  const enrollment = Number(profile.enrollment.replace(/\D/g, "")) || 0;
  const share = enrollment && municipio?.mat ? (enrollment / municipio.mat) * 100 : undefined;
  // A etapa da cidade em que a idade mais passa a matrícula, se houver.
  const open = place.cityBands
    .filter((band) => band.age > 0 && band.enrolled / band.age < 0.75)
    .sort((a, b) => a.enrolled / a.age - b.enrolled / b.age)[0];
  const lead = actions[0];

  return (
    <>
      <header>
        <p className="text-sm text-ink-2">
          <span className="font-semibold text-brand-strong">
            {greeting(now)}, {user.name.split(" ")[0]}.
          </span>{" "}
          {today}.
        </p>
        <h1 className="mt-2 max-w-3xl font-serif text-[2.5rem] leading-[1.08] font-medium text-ink text-balance">{spineLine(place)}</h1>
      </header>

      <form action="/assistente" className="mt-7 max-w-3xl">
        <div className="flex items-center gap-2 rounded-2xl border border-line-strong bg-surface py-1.5 pr-1.5 pl-4 shadow-card focus-within:border-brand">
          <label htmlFor="pergunta-descubra" className="sr-only">
            Pergunta ao assistente
          </label>
          <input
            id="pergunta-descubra"
            name="q"
            required
            maxLength={500}
            autoComplete="off"
            placeholder={`Pergunte sobre ${profile.institutionName}: matrícula, mensalidade, concorrência`}
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
          />
          <button type="submit" aria-label="Perguntar ao assistente" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-strong">
            <ArrowUp aria-hidden className="size-4" />
          </button>
        </div>
      </form>

      <div className="mt-8">
        <KpiStrip
          items={[
            {
              label: municipio ? `Matrículas em ${municipio.nome}` : "Matrículas na cidade",
              value: municipio ? int(municipio.mat) : "—",
              detail: municipio ? `${int(municipio.esc)} escolas, Censo 2025` : "a cidade da ficha não bateu",
            },
            {
              label: "A sua escola na cidade",
              value: share !== undefined ? formatPercent(share) : "—",
              detail: enrollment ? `${int(enrollment)} matrículas na ficha` : "falta a matrícula na ficha",
            },
            {
              label: open ? `Fora da escola, ${open.ageLabel}` : "Idade e matrícula",
              value: open ? int(open.age - open.enrolled) : municipio ? "Em ordem" : "—",
              detail: open ? `${open.stage.toLowerCase()}: pessoas a mais que matrículas` : municipio ? "a matrícula acompanha a idade" : "sem recorte municipal",
            },
            {
              label: "Ocupação das turmas",
              value: profile.occupancy || "—",
              detail: profile.occupancy ? "informado na ficha" : "falta na ficha",
            },
          ]}
        />
      </div>

      {lead ? (
        <section aria-labelledby="primeira-acao" className="card mt-6 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p id="primeira-acao" className="text-sm font-semibold text-brand-strong">
              A primeira ação deste ano
            </p>
            <Link href="/acoes" className="-my-2 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-ink-2 hover:text-ink">
              Ver as {actions.length} ações
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
          <h2 className="mt-1 max-w-3xl font-serif text-[1.75rem] leading-[1.15] font-medium text-ink text-balance">{lead.title}</h2>
          <p className="mt-3 max-w-3xl text-ink">{lead.move}</p>
          <p className="mt-2 max-w-3xl text-ink-2">{lead.why}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Ask q={`${lead.title}. ${lead.move}`}>Levar ao assistente</Ask>
            <span className="text-sm text-ink-3">{lead.source}</span>
          </div>
        </section>
      ) : null}
    </>
  );
}

/** Atalhos para as três partes da página. Gruda abaixo do cabeçalho enquanto a pessoa rola. */
function PartNav() {
  const parts = [
    { href: "#mercado", label: "Mercado" },
    { href: "#mapa", label: "Mapa por estado" },
    { href: "#noticias", label: "Notícias" },
  ];
  return (
    <nav
      aria-label="Partes desta página"
      className="scroll-strip sticky top-[76px] z-10 mt-8 w-fit max-w-full rounded-full border border-line bg-surface/95 p-1 shadow-lift backdrop-blur"
    >
      <ul className="flex w-max gap-0.5">
        {parts.map((part) => (
          <li key={part.href}>
            <a href={part.href} className="flex h-9 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap text-ink-2 transition-colors hover:bg-sunken hover:text-ink">
              {part.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Os recortes do mercado, cada um em sua página. */
function Deeper() {
  const links = [{ href: "/mercado/escola", label: "Minha escola" }, ...SECTIONS.map((section) => ({ href: `/mercado/${section.slug}`, label: section.label }))];
  return (
    <nav aria-labelledby="aprofundar" className="mt-6">
      <h3 id="aprofundar" className="text-sm font-semibold text-ink">
        Aprofundar por recorte
      </h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface pr-3 pl-4 text-sm font-medium text-ink-2 transition-colors hover:border-ink-3 hover:text-ink"
            >
              {link.label}
              <ArrowRight aria-hidden className="size-4 text-ink-3" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function newsHref(params: { tema?: string; antes?: string }) {
  const query = new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])));
  return `/descubra${query.size ? `?${query}` : ""}#noticias`;
}

async function TopicTabs({ searchParams }: Props) {
  const tema = first((await searchParams).tema);
  const tabs = [{ href: newsHref({}), label: "Tudo", active: !isTopic(tema) }].concat(
    TOPICS.map((topic) => ({ href: newsHref({ tema: topic.slug }), label: topic.label, active: tema === topic.slug })),
  );
  return (
    <nav aria-label="Tema das notícias" className="scroll-strip -mx-5 mb-6 px-5">
      <ul className="flex w-max gap-2">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={tab.active ? "true" : undefined}
              className={cn(
                "flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors",
                tab.active ? "bg-ink text-surface" : "border border-line-strong bg-surface text-ink-2 hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

async function LastUpdate() {
  const finishedAt = await getLastFeedRun();
  if (!finishedAt) return null;
  return (
    <p className="text-sm text-ink-3">
      Atualizado <time dateTime={finishedAt}>{formatRelative(finishedAt, new Date())}</time>
    </p>
  );
}

async function Stories({ searchParams }: Props) {
  const params = await searchParams;
  const tema = first(params.tema);
  const topic = isTopic(tema) ? tema : undefined;
  const antes = first(params.antes);
  const before = antes && !Number.isNaN(Date.parse(antes)) ? new Date(antes).toISOString() : undefined;

  const [stories, school] = await Promise.all([getStories({ topic, before }), getSchool()]);
  const now = new Date();
  // O briefing da escola abre só a primeira página, sem filtro de tema.
  const briefing = school && !topic && !before ? <Briefing school={school} stories={stories} /> : null;

  if (stories.length === 0) {
    if (before) {
      return (
        <EmptyState title="Você chegou ao fim" action={<Link href={newsHref({ tema: topic })} className={buttonClass("secondary")}>Voltar às mais recentes</Link>}>
          Não há notícias mais antigas que estas.
        </EmptyState>
      );
    }
    if (topic) {
      return (
        <EmptyState title="Nada neste tema por enquanto" action={<Link href={newsHref({})} className={buttonClass("secondary")}>Ver todas as notícias</Link>}>
          Quando sair uma matéria sobre o tema, ela aparece aqui.
        </EmptyState>
      );
    }
    return (
      <div className="flex flex-col gap-5">
        {briefing}
        <EmptyState title="Ainda não há notícias">
          A coleta de notícias da Agência Brasil e do G1 roda a cada 20 minutos. As primeiras matérias aparecem aqui depois da próxima rodada.
        </EmptyState>
      </div>
    );
  }

  // A primeira página abre com um destaque; as seguintes são só a grade.
  const lead = before ? null : stories[0];
  const rest = before ? stories : stories.slice(1);
  const last = stories[stories.length - 1];

  return (
    <div className="flex flex-col gap-5">
      {briefing}
      {lead ? <LeadStory story={lead} now={now} /> : null}
      <StoryGrid stories={rest} now={now} />
      <div className="flex justify-center gap-3 pt-3">
        {before ? (
          <Link href={newsHref({ tema: topic })} className={buttonClass("secondary")}>
            Voltar às mais recentes
          </Link>
        ) : null}
        {stories.length === PAGE_SIZE ? (
          <Link href={newsHref({ tema: topic, antes: last.publishedAt })} className={buttonClass("secondary")}>
            Ver notícias mais antigas
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function StoriesSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="card grid gap-6 p-6 md:grid-cols-2">
        <div className="skeleton aspect-[16/10] w-full" />
        <div>
          <div className="skeleton h-4 w-24" />
          <div className="skeleton mt-3 h-8 w-full" />
          <div className="skeleton mt-2 h-8 w-3/4" />
          <div className="skeleton mt-4 h-4 w-full" />
        </div>
      </div>
      <StoryGridSkeleton />
    </div>
  );
}

function MarketSkeleton() {
  return (
    <div aria-busy="true">
      <div className="skeleton h-5 w-24" />
      <div className="skeleton mt-2 h-10 w-full max-w-2xl" />
      <div className="mt-6">
        <KpiStripSkeleton />
      </div>
      <div className="skeleton mt-6 h-[520px] w-full rounded-card" />
      <span className="sr-only">Carregando o mercado…</span>
    </div>
  );
}

export default function DiscoverPage(props: Props) {
  return (
    <>
      <Suspense
        fallback={
          <div aria-busy="true">
            <div className="skeleton h-5 w-64" />
            <div className="skeleton mt-3 h-12 w-full max-w-2xl" />
            <div className="skeleton mt-7 h-14 w-full max-w-3xl rounded-2xl" />
            <div className="mt-8">
              <KpiStripSkeleton />
            </div>
            <span className="sr-only">Carregando a leitura de hoje…</span>
          </div>
        }
      >
        <Reading />
      </Suspense>

      <PartNav />

      <section id="mercado" aria-label="Mercado" className="scroll-mt-32 pt-10">
        <Suspense fallback={<MarketSkeleton />}>
          <Panorama>
            <div id="mapa" className="scroll-mt-32">
              <StateMap />
            </div>
          </Panorama>
        </Suspense>
        <Deeper />
      </section>

      <section id="noticias" aria-labelledby="noticias-titulo" className="scroll-mt-32 pt-12">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 id="noticias-titulo" className="text-sm font-semibold text-brand-strong">
              Notícias
            </h2>
            <p className="mt-1 max-w-3xl font-serif text-[2rem] leading-[1.15] font-medium text-ink text-balance">O que mudou na educação</p>
          </div>
          <Suspense fallback={null}>
            <LastUpdate />
          </Suspense>
        </header>

        <Suspense fallback={<div className="mb-6 h-9" />}>
          <TopicTabs {...props} />
        </Suspense>
        <Suspense fallback={<StoriesSkeleton />}>
          <Stories {...props} />
        </Suspense>
      </section>
    </>
  );
}
