import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ThreadList } from "@/components/escola/thread-list";
import { PageHeader } from "@/components/market/market-ui";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getMemory, getThreads } from "@/lib/data/school";
import { formatRelative } from "@/lib/format";

export const metadata: Metadata = { title: "Conversas" };

/** O que o assistente já sabe da escola: saiu do que a pessoa contou nas conversas. */
async function Dossier() {
  const memory = await getMemory();
  const groups = [
    { title: "O que você contou", items: memory.facts },
    { title: "O que você quer decidir", items: memory.priorities },
    { title: "Decisões em aberto", items: memory.openQuestions },
  ].filter((group) => group.items.length > 0);

  return (
    <section aria-labelledby="dossie" className="card p-5">
      <h2 id="dossie" className="font-semibold text-ink">
        Dossiê
      </h2>
      {groups.length === 0 ? (
        <p className="mt-1 text-sm text-ink-2">
          Ainda vazio. Quando você contar ao assistente quantos alunos tem, quanto cobra ou o que pensa em mudar, isso fica guardado aqui e entra nas
          próximas respostas.
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-4">
          {groups.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm text-ink-3">{group.title}</h3>
              <ul className="mt-1 flex flex-col gap-1 text-ink">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

async function Threads() {
  const threads = await getThreads();
  if (threads.length === 0) {
    return (
      <EmptyState title="Nenhuma conversa ainda" action={<Link href="/assistente" className={buttonClass("primary")}>Fazer a primeira pergunta</Link>}>
        Cada pergunta ao assistente abre uma conversa, e ela fica guardada aqui.
      </EmptyState>
    );
  }
  const now = new Date();
  return (
    <section aria-labelledby="todas" className="card">
      <h2 id="todas" className="px-5 pt-5 font-semibold text-ink">
        As {threads.length} mais recentes
      </h2>
      <ThreadList threads={threads.map((thread) => ({ ...thread, when: formatRelative(thread.updatedAt, now) }))} />
    </section>
  );
}

export default function ThreadsPage() {
  return (
    <>
      <PageHeader title="Conversas" headline="O que você já perguntou ao assistente">
        <Link href="/assistente" className={buttonClass("primary")}>
          Abrir nova conversa
        </Link>
      </PageHeader>
      <div className="grid items-start gap-6 *:min-w-0 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Suspense fallback={<div className="skeleton h-72 w-full rounded-card" />}>
          <Threads />
        </Suspense>
        <Suspense fallback={<div className="skeleton h-48 w-full rounded-card" />}>
          <Dossier />
        </Suspense>
      </div>
    </>
  );
}
