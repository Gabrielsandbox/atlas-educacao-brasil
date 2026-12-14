import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Briefing } from "@/components/feed/briefing";
import { LeadStory, StoryGrid, StoryGridSkeleton } from "@/components/feed/story-card";
import { PageHeader } from "@/components/market/market-ui";
import { SnapshotList } from "@/components/market/snapshot-list";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import { PAGE_SIZE, TOPICS, getLastFeedRun, getStories, isTopic } from "@/lib/data/feed";
import { getObservations } from "@/lib/data/market";
import { getSchool } from "@/lib/data/school";
import { formatRelative } from "@/lib/format";
import { SNAPSHOT_INDICATORS, buildSnapshot } from "@/lib/market/snapshot";

export const metadata: Metadata = { title: "Feed" };

type Props = PageProps<"/feed">;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function TopicTabs({ searchParams }: Props) {
  const tema = first((await searchParams).tema);
  const tabs = [{ href: "/feed", label: "Tudo", active: !isTopic(tema) }].concat(
    TOPICS.map((topic) => ({ href: `/feed?tema=${topic.slug}`, label: topic.label, active: tema === topic.slug })),
  );
  return (
    <nav aria-label="Tema" className="scroll-strip -mx-5 mb-6 px-5">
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
  // O briefing da escola abre só a primeira página do feed completo.
  const briefing = school && !topic && !before ? <Briefing school={school} stories={stories} /> : null;

  if (stories.length === 0) {
    if (before) {
      return (
        <EmptyState title="Você chegou ao fim" action={<Link href={topic ? `/feed?tema=${topic}` : "/feed"} className={buttonClass("secondary")}>Voltar às mais recentes</Link>}>
          Não há notícias mais antigas que estas.
        </EmptyState>
      );
    }
    if (topic) {
      return (
        <EmptyState title="Nada neste tema por enquanto" action={<Link href="/feed" className={buttonClass("secondary")}>Ver todas as notícias</Link>}>
          Quando sair uma matéria sobre o tema, ela aparece aqui.
        </EmptyState>
      );
    }
    return (
      <div className="flex flex-col gap-5">
        {briefing}
        <EmptyState title="O feed ainda está vazio">
        A coleta de notícias da Agência Brasil e do G1 roda a cada 20 minutos. As primeiras matérias aparecem aqui depois da próxima rodada.
        </EmptyState>
      </div>
    );
  }

  // A primeira página abre com um destaque; as seguintes são só a grade.
  const lead = before ? null : stories[0];
  const rest = before ? stories : stories.slice(1);
  const last = stories[stories.length - 1];
  const olderHref = `/feed?${new URLSearchParams({ ...(topic ? { tema: topic } : {}), antes: last.publishedAt })}`;

  return (
    <div className="flex flex-col gap-5">
      {briefing}
      {lead ? <LeadStory story={lead} now={now} /> : null}
      <StoryGrid stories={rest} now={now} />
      <div className="flex justify-center gap-3 pt-3">
        {before ? (
          <Link href={topic ? `/feed?tema=${topic}` : "/feed"} className={buttonClass("secondary")}>
            Voltar às mais recentes
          </Link>
        ) : null}
        {stories.length === PAGE_SIZE ? (
          <Link href={olderHref} className={buttonClass("secondary")}>
            Ver notícias mais antigas
          </Link>
        ) : null}
      </div>
    </div>
  );
}

async function MarketRail() {
  const items = buildSnapshot(await getObservations(SNAPSHOT_INDICATORS));
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="mercado-em-numeros" className="rounded-card border border-line bg-surface">
      <h2 id="mercado-em-numeros" className="px-5 pt-5 font-semibold text-ink">
        Mercado em números
      </h2>
      <div className="mt-2 px-2 pb-2">
        <SnapshotList items={items} />
      </div>
    </section>
  );
}

function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-6 rounded-card border border-line bg-surface p-6 md:grid-cols-2">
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

export default function FeedPage(props: Props) {
  return (
    <>
      <PageHeader title="Feed" headline="O que mudou na educação">
        <Suspense fallback={null}>
          <LastUpdate />
        </Suspense>
      </PageHeader>

      <Suspense fallback={<div className="mb-6 h-9" />}>
        <TopicTabs {...props} />
      </Suspense>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Suspense fallback={<FeedSkeleton />}>
          <Stories {...props} />
        </Suspense>
        <aside className="xl:sticky xl:top-24">
          <Suspense fallback={<div className="skeleton h-80 w-full rounded-card" />}>
            <MarketRail />
          </Suspense>
        </aside>
      </div>
    </>
  );
}
