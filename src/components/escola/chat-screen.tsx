"use client";

import { ArrowUp, ArrowUpRight, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BrandMark } from "@/components/shell/brand";
import { askAtlas } from "@/lib/actions/agent";
import { cn } from "@/lib/cn";
import type { ChatMessage } from "@/lib/escola/reply";

type Props = {
  threadId: string | null;
  initialMessages: ChatMessage[];
  /** Perguntas de partida, escritas a partir da leitura desta escola. */
  starters: string[];
  /** Pergunta que veio de outra tela ("Levar ao assistente"): é enviada ao abrir. */
  question?: string;
};

export function ChatScreen({ threadId: initialThreadId, initialMessages, starters, question }: Props) {
  const [threadId, setThreadId] = useState(initialThreadId);
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const sentQuestion = useRef(false);
  const started = messages.length > 0;

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    setDraft("");
    setError("");
    setPending(true);
    setMessages((current) => [...current, { role: "user", content, sources: [], follow: [] }]);

    const result = await askAtlas(threadId, content).catch(() => null);
    if (result?.ok) {
      setMessages((current) => [...current, result.message]);
      if (result.threadId !== threadId) {
        setThreadId(result.threadId);
        // Troca só o endereço: a conversa continua montada, sem recarregar a tela.
        window.history.replaceState(null, "", `/assistente?t=${result.threadId}`);
      }
    } else {
      // A pergunta volta para o campo, para a pessoa tentar de novo sem redigitar.
      setMessages((current) => current.slice(0, -1));
      setDraft(content);
      setError(result?.error ?? "O analista não respondeu. Tente de novo.");
    }
    setPending(false);
  }

  useEffect(() => {
    if (!question || sentQuestion.current) return;
    sentQuestion.current = true;
    window.history.replaceState(null, "", "/assistente");
    void send(question);
    // `send` muda a cada render; a pergunta inicial só pode ser enviada uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length, pending]);

  const composer = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send(draft);
      }}
    >
      <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-surface px-3 py-2 shadow-sm focus-within:border-brand">
        <label htmlFor="pergunta" className="sr-only">
          Pergunta ao assistente
        </label>
        <textarea
          id="pergunta"
          value={draft}
          rows={started ? 1 : 2}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void send(draft);
            }
          }}
          placeholder="Pergunte sobre matrícula, mensalidade, FUNDEB, concorrência"
          className="max-h-40 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-[15px] text-ink outline-none placeholder:text-ink-3"
        />
        <button
          type="submit"
          disabled={pending || draft.trim().length === 0}
          aria-label="Enviar pergunta"
          className="mb-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-strong disabled:opacity-40"
        >
          {pending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <ArrowUp aria-hidden className="size-4" />}
        </button>
      </div>
    </form>
  );

  const errorNote = error ? (
    <p role="alert" className="mt-3 rounded-control bg-danger-soft px-3 py-2.5 text-sm text-danger">
      {error}
    </p>
  ) : null;

  if (!started) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-16rem)] max-w-2xl flex-col justify-center py-8">
        <h1 className="text-center font-serif text-[2.25rem] leading-[1.1] font-medium text-ink text-balance">
          O que muda a matrícula da sua escola.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-center text-ink-2">
          Censo, IDEB, FUNDEB e as notícias. O que você contar sobre a sua escola fica no dossiê e muda a próxima resposta.
        </p>
        <div className="mt-8">{composer}</div>
        {errorNote}
        <p className="mt-2 px-1 text-sm text-ink-3">Consulta o censo, o IDEB, o FUNDEB e o feed. Não inventa município.</p>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {starters.map((item) => (
            <li key={item}>
              <button
                type="button"
                disabled={pending}
                onClick={() => void send(item)}
                className="flex min-h-12 w-full items-center justify-between gap-4 py-2.5 text-left text-ink-2 hover:text-ink"
              >
                <span>{item}</span>
                <ArrowUpRight aria-hidden className="size-4 shrink-0 text-ink-3" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-12rem)] max-w-3xl flex-col">
      <h1 className="sr-only">Conversa com o assistente</h1>
      <div className="flex flex-1 flex-col gap-8 pb-6" aria-live="polite">
        {messages.map((message, index) =>
          message.role === "user" ? (
            <p key={index} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-brand-soft px-4 py-3 whitespace-pre-wrap text-ink">
              {message.content}
            </p>
          ) : (
            <article key={index}>
              <p className="flex items-center gap-2 text-sm font-semibold text-brand-strong">
                <span aria-hidden className="flex size-6 items-center justify-center rounded-full bg-board text-chalk">
                  <BrandMark className="size-3.5" />
                </span>
                Analista
              </p>
              <Answer text={message.content} />
              {message.sources.length > 0 ? (
                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Fontes">
                  {message.sources.map((source) => (
                    <li key={source} className="rounded-full border border-line-strong px-2.5 py-1 text-xs font-medium text-ink-2">
                      {source}
                    </li>
                  ))}
                </ul>
              ) : null}
              {message.follow.length > 0 && index === messages.length - 1 ? (
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {message.follow.map((item) => (
                    <li key={item}>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => void send(item)}
                        className="flex min-h-11 w-full items-center justify-between gap-4 py-2 text-left text-sm text-ink-2 hover:text-ink"
                      >
                        {item}
                        <ArrowUpRight aria-hidden className="size-4 shrink-0 text-ink-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          ),
        )}
        {pending ? (
          <div role="status" className="flex items-center gap-3 text-sm text-ink-3">
            <span aria-hidden className="flex h-8 items-center gap-1 rounded-full bg-surface px-3 shadow-card">
              {[0, 1, 2].map((dot) => (
                <span key={dot} className="size-1.5 rounded-full bg-brand" style={{ animation: `typing 1.2s ${dot * 0.15}s ease-in-out infinite` }} />
              ))}
            </span>
            Consultando o censo e as notícias…
          </div>
        ) : null}
        <div ref={end} />
      </div>
      <div className={cn("sticky bottom-4 bg-paper pt-2", "before:pointer-events-none before:absolute before:inset-x-0 before:-top-6 before:h-6 before:bg-gradient-to-t before:from-paper")}>
        {composer}
        {errorNote}
      </div>
    </div>
  );
}

/** Texto do analista: parágrafos, listas com hífen e **negrito**. */
function Answer({ text }: { text: string }) {
  return (
    <div className="mt-2 flex max-w-[70ch] flex-col gap-3 text-ink">
      {text.split(/\n{2,}/).map((block, index) => {
        const lines = block.split("\n").filter(Boolean);
        if (lines.length > 0 && lines.every((line) => line.trim().startsWith("- "))) {
          return (
            <ul key={index} className="flex list-disc flex-col gap-1.5 pl-5">
              {lines.map((line) => (
                <li key={line}>
                  <Rich text={line.replace(/^\s*-\s*/, "")} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="whitespace-pre-line">
            <Rich text={block} />
          </p>
        );
      })}
    </div>
  );
}

function Rich({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}
