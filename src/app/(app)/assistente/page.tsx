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
    <Suspense
      fallback={
        // Mesmas medidas da tela inicial: quando o campo chega, nada muda de lugar.
        <div aria-busy="true" className="mx-auto w-full max-w-[640px] pt-[max(1.5rem,9vh)]">
          <div className="skeleton mx-auto size-10 rounded-full" />
          <div className="skeleton mx-auto mt-3 h-8 w-72 max-w-full" />
          <div className="skeleton mt-10 h-[120px] w-full rounded-2xl" />
          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            <div className="skeleton h-[108px] rounded-lg" />
            <div className="skeleton h-[108px] rounded-lg" />
          </div>
          <span className="sr-only">Carregando o assistente…</span>
        </div>
      }
    >
      <Chat {...props} />
    </Suspense>
  );
}
