import type { Metadata } from "next";
import { Suspense } from "react";

import { ChatScreen } from "@/components/escola/chat-screen";
import { getUsageSummary } from "@/lib/data/assistant";
import { getThread, requireSchool } from "@/lib/data/school";

export const metadata: Metadata = { title: "Assistente" };

type Props = PageProps<"/assistente">;

async function Chat({ searchParams }: Props) {
  const school = await requireSchool();
  const { t, q } = await searchParams;
  const [thread, usage] = await Promise.all([typeof t === "string" ? getThread(t) : null, getUsageSummary()]);

  // As perguntas de partida saem da leitura desta escola, não de uma lista fixa.
  const starters = [
    `Na minha escola, ${school.place.cityLabel}. O que a demografia muda este ano?`,
    school.actions[0]
      ? `${school.actions[0].title}. Como eu faço isso na prática?`
      : "Posso mexer na mensalidade sem saber o que o censo diz do meu segmento?",
    `A frase do meu anúncio é: ${school.plan.say} Fecha com o censo?`,
  ];

  return (
    <ChatScreen
      key={thread?.id ?? "nova"}
      threadId={thread?.id ?? null}
      initialMessages={thread?.messages ?? []}
      starters={starters}
      question={!thread && typeof q === "string" ? q.slice(0, 500) : undefined}
      usage={usage}
    />
  );
}

export default function AssistantPage(props: Props) {
  return (
    <Suspense fallback={<div aria-busy="true" className="mx-auto max-w-2xl py-24"><div className="skeleton mx-auto h-10 w-3/4" /><div className="skeleton mt-8 h-24 w-full rounded-2xl" /><span className="sr-only">Carregando o assistente…</span></div>}>
      <Chat {...props} />
    </Suspense>
  );
}
