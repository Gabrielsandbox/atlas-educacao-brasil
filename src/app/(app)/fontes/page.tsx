import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader, Panel } from "@/components/market/market-ui";
import { EmptyState } from "@/components/ui/empty-state";
import { getDataSources, type DataSource } from "@/lib/data/market";

export const metadata: Metadata = { title: "Fontes" };

const STATUS_HELP = [
  { term: "Oficial", text: "Valor publicado pela fonte, sem ajuste." },
  { term: "Aproximado", text: "Valor arredondado ou em ordem de grandeza." },
  { term: "Estimativa", text: "Projeção da própria fonte, ainda sem fechamento." },
  { term: "Reconstrução", text: "Série remontada a partir de notas estatísticas de anos anteriores." },
];

async function Sources() {
  const sources = await getDataSources();
  if (sources.length === 0) {
    return <EmptyState title="Nenhuma fonte cadastrada">O catálogo de fontes entra junto com a carga de dados do pipeline.</EmptyState>;
  }

  const groups = new Map<string, DataSource[]>();
  for (const source of sources) groups.set(source.segment, [...(groups.get(source.segment) ?? []), source]);

  return (
    <div className="flex flex-col gap-8">
      {[...groups].map(([segment, items]) => (
        <section key={segment} aria-labelledby={`fontes-${segment}`}>
          <h2 id={`fontes-${segment}`} className="mb-3 font-semibold text-ink">
            {segment}
          </h2>
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {items.map((source) => (
              <li key={source.slug} className="grid gap-x-6 gap-y-1 px-5 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  {source.url ? (
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline-offset-4 hover:underline">
                      {source.name}
                    </a>
                  ) : (
                    <span className="font-medium text-ink">{source.name}</span>
                  )}
                  <p className="text-sm text-ink-2">
                    {source.publisher}
                    {source.notes ? `. ${source.notes}` : ""}
                  </p>
                </div>
                <p className="text-sm text-ink-2">
                  {source.kind}
                  {source.format ? <span className="block text-ink-3">{source.format}</span> : null}
                </p>
                <p className="text-sm text-ink-2">
                  {source.coverage}
                  {source.update_frequency ? <span className="block text-ink-3">Atualização {source.update_frequency.toLowerCase()}</span> : null}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function SourcesPage() {
  return (
    <>
      <PageHeader title="Fontes" headline="De onde vem cada número" />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Suspense fallback={<div className="skeleton h-96 w-full rounded-card" />}>
          <Sources />
        </Suspense>
        <Panel title="Como ler os números" className="xl:sticky xl:top-24">
          <dl className="flex flex-col gap-3 text-sm">
            {STATUS_HELP.map((item) => (
              <div key={item.term}>
                <dt className="font-medium text-ink">{item.term}</dt>
                <dd className="text-ink-2">{item.text}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </>
  );
}
