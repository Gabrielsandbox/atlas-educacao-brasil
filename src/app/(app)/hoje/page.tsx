import { ArrowRight, ArrowUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Ask } from "@/components/escola/ask";
import { KpiStrip, KpiStripSkeleton } from "@/components/market/kpi-strip";
import { SnapshotList } from "@/components/market/snapshot-list";
import { getCurrentUser } from "@/lib/auth";
import { getStories } from "@/lib/data/feed";
import { getObservations } from "@/lib/data/market";
import { requireSchool } from "@/lib/data/school";
import { int } from "@/lib/escola/atlas-data";
import { spineLine } from "@/lib/escola/lugar";
import { formatPercent, formatRelative } from "@/lib/format";
import { SNAPSHOT_INDICATORS, buildSnapshot } from "@/lib/market/snapshot";

export const metadata: Metadata = { title: "Hoje" };

const TIME_ZONE = "America/Sao_Paulo";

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
          <label htmlFor="pergunta-hoje" className="sr-only">
            Pergunta ao assistente
          </label>
          <input
            id="pergunta-hoje"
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
              detail: municipio ? `${int(municipio.esc)} escolas, Censo 2024` : "a cidade da ficha não bateu",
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
            <Link href="/acoes" className="inline-flex items-center gap-1 text-sm font-medium text-ink-2 hover:text-ink">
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

async function LatestStories() {
  const stories = await getStories({ limit: 4 });
  const now = new Date();
  return (
    <section aria-labelledby="hoje-feed" className="card">
      <div className="flex items-baseline justify-between gap-3 px-5 pt-5">
        <h2 id="hoje-feed" className="font-semibold text-ink">
          No feed
        </h2>
        <Link href="/feed" className="inline-flex items-center gap-1 text-sm font-medium text-ink-2 hover:text-ink">
          Abrir o feed
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
      {stories.length === 0 ? (
        <p className="px-5 pt-3 pb-5 text-ink-2">A coleta de notícias roda a cada 20 minutos. As primeiras matérias aparecem aqui.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line px-5 pb-2">
          {stories.map((story) => (
            <li key={story.id} className="py-3">
              <a href={story.sources[0]?.url} target="_blank" rel="noopener noreferrer" className="font-serif text-lg leading-snug font-medium text-ink underline-offset-4 hover:underline">
                {story.title}
              </a>
              <p className="mt-0.5 text-sm text-ink-3">
                {[...new Set(story.sources.map((source) => source.name))].join(", ")}, <time dateTime={story.publishedAt}>{formatRelative(story.publishedAt, now)}</time>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Market() {
  const items = buildSnapshot(await getObservations(SNAPSHOT_INDICATORS));
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="hoje-mercado" className="card">
      <h2 id="hoje-mercado" className="px-5 pt-5 font-semibold text-ink">
        Mercado em números
      </h2>
      <div className="mt-2 px-2 pb-2">
        <SnapshotList items={items} />
      </div>
    </section>
  );
}

export default function TodayPage() {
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

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Suspense fallback={<div className="skeleton h-72 w-full rounded-card" />}>
          <LatestStories />
        </Suspense>
        <Suspense fallback={<div className="skeleton h-72 w-full rounded-card" />}>
          <Market />
        </Suspense>
      </div>
    </>
  );
}
