import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { StoryGrid, StoryGridSkeleton } from "@/components/feed/story-card";
import { PageHeader } from "@/components/market/market-ui";
import { EmptyState } from "@/components/ui/empty-state";
import { getStories } from "@/lib/data/feed";
import { searchIndicators } from "@/lib/data/market";
import { SECTIONS, SEGMENT_SECTION } from "@/lib/market/sections";

export const metadata: Metadata = { title: "Busca" };

type Props = PageProps<"/busca">;

async function Results({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 100) ?? "";

  if (!query) {
    return <EmptyState title="O que você procura?">Digite um termo no campo de busca, como Enem, FUNDEB ou alfabetização.</EmptyState>;
  }

  const [indicators, stories] = await Promise.all([searchIndicators(query), getStories({ query, limit: 30 })]);

  if (indicators.length === 0 && stories.length === 0) {
    return (
      <EmptyState title={`Nada encontrado para “${query}”`}>
        Tente um termo mais curto ou outra grafia. A busca cobre os títulos e resumos das notícias e os nomes dos indicadores.
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <p className="text-ink-2" role="status">
        Resultados para <strong className="font-semibold text-ink">“{query}”</strong>
      </p>

      {indicators.length ? (
        <section aria-labelledby="busca-indicadores">
          <h2 id="busca-indicadores" className="mb-3 font-semibold text-ink">
            Indicadores
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {indicators.map((indicator) => {
              const section = SEGMENT_SECTION[indicator.segment];
              const label = SECTIONS.find((item) => item.slug === section)?.label;
              return (
                <li key={indicator.slug}>
                  <Link
                    href={section ? `/mercado/${section}` : "/mercado"}
                    className="block h-full rounded-card border border-line bg-surface p-4 hover:border-line-strong"
                  >
                    <span className="block font-medium text-ink">{indicator.name}</span>
                    {indicator.description ? <span className="mt-1 block text-sm text-ink-2">{indicator.description}</span> : null}
                    {label ? <span className="mt-2 block text-sm text-brand-strong">Em {label}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {stories.length ? (
        <section aria-labelledby="busca-noticias">
          <h2 id="busca-noticias" className="mb-3 font-semibold text-ink">
            Notícias
          </h2>
          <StoryGrid stories={stories} now={new Date()} />
        </section>
      ) : null}
    </div>
  );
}

export default function SearchPage(props: Props) {
  return (
    <>
      <PageHeader title="Busca" />
      <Suspense fallback={<StoryGridSkeleton count={3} />}>
        <Results {...props} />
      </Suspense>
    </>
  );
}
