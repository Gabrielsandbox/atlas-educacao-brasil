"use client";

import { ArrowUp, ArrowUpRight, Check, Copy, Mic, Square } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { useDictation } from "@/components/escola/use-dictation";
import { BrandMark } from "@/components/shell/brand";
import type { AskEvent } from "@/lib/assistente/ask";
import { limitMessage, toUsageSummary, type UsageSummary } from "@/lib/assistente/usage";
import { cn } from "@/lib/cn";
import { visibleText, type ChatMessage } from "@/lib/escola/reply";

type Props = {
  threadId: string | null;
  initialMessages: ChatMessage[];
  /** Perguntas de partida, escritas a partir da leitura desta escola. */
  starters: string[];
  /** Pergunta que veio de outra tela ("Levar ao assistente"): é enviada ao abrir. */
  question?: string;
  /** Quanto da franquia do mês a conta já usou. */
  usage: UsageSummary | null;
};

/** A resposta que está chegando: o texto até aqui e o que o analista está consultando. */
type Live = { text: string; status: string };

const NO_ANSWER = "O analista não respondeu. Tente de novo.";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function ChatScreen({ threadId: initialThreadId, initialMessages, starters, question, usage: initialUsage }: Props) {
  const router = useRouter();
  const [threadId, setThreadId] = useState(initialThreadId);
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [live, setLive] = useState<Live | null>(null);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState(initialUsage);
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const request = useRef<AbortController | null>(null);
  const sentQuestion = useRef(false);

  const started = messages.length > 0;
  const pending = live !== null;
  const limit = usage ? limitMessage(usage) : null;

  const dictation = useDictation(
    useCallback((phrase: string) => {
      setDraft((current) => (current.trim() ? `${current.trimEnd()} ${phrase}` : phrase.charAt(0).toUpperCase() + phrase.slice(1)));
    }, []),
  );

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending || limit) return;
    dictation.stop();
    setDraft("");
    setError("");
    setLive({ text: "", status: "" });
    setMessages((current) => [...current, { role: "user", content, sources: [], follow: [] }]);

    const controller = new AbortController();
    request.current = controller;
    // Vira null quando a resposta chega inteira; vazio quando a pessoa mandou parar.
    let failure: string | null = "A conexão caiu no meio da resposta. Tente de novo.";

    try {
      const response = await fetch("/api/assistente", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ threadId, question: content }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("ndjson")) {
        const payload = (await response.json().catch(() => null)) as { error?: string; usage?: unknown } | null;
        if (payload?.usage) setUsage(toUsageSummary(payload.usage));
        // Sem sessão, o proxy devolve a página de entrada no lugar da resposta.
        const signedOut = response.status === 401 || response.redirected;
        failure = payload?.error ?? (signedOut ? "Sua sessão terminou. Entre de novo para continuar." : NO_ANSWER);
      } else {
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          let breakAt = buffer.indexOf("\n");
          while (breakAt >= 0) {
            const line = buffer.slice(0, breakAt).trim();
            buffer = buffer.slice(breakAt + 1);
            breakAt = buffer.indexOf("\n");
            if (!line) continue;
            const event = JSON.parse(line) as AskEvent;
            if (event.type === "status") setLive((current) => current && { ...current, status: event.label });
            else if (event.type === "delta") setLive((current) => current && { text: current.text + event.text, status: "" });
            else if (event.type === "reset") setLive((current) => current && { ...current, text: "" });
            else if (event.type === "error") {
              failure = event.message;
              if (event.usage) setUsage(event.usage);
            } else {
              failure = null;
              setMessages((current) => [...current, event.message]);
              if (event.usage) setUsage(event.usage);
              if (event.threadId !== threadId) {
                setThreadId(event.threadId);
                // Troca só o endereço: a conversa continua montada, sem recarregar a tela.
                window.history.replaceState(null, "", `/assistente?t=${event.threadId}`);
              }
            }
          }
        }
      }
    } catch {
      if (controller.signal.aborted) failure = "";
    }

    request.current = null;
    setLive(null);
    if (failure === null) {
      // A lista de conversas e o dossiê ficam na barra lateral, em todas as páginas.
      router.refresh();
      return;
    }
    // A pergunta volta para o campo, para a pessoa tentar de novo sem redigitar.
    setMessages((current) => current.slice(0, -1));
    setDraft(content);
    if (failure) setError(failure);
  }

  useEffect(() => {
    if (!question || sentQuestion.current) return;
    sentQuestion.current = true;
    window.history.replaceState(null, "", "/assistente");
    void send(question);
    // `send` muda a cada render; a pergunta inicial só pode ser enviada uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question]);

  // Sair da tela no meio da resposta cancela a chamada.
  useEffect(() => () => request.current?.abort(), []);

  const liveLength = live?.text.length ?? 0;
  const liveStatus = live?.status ?? "";
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: liveLength > 0 ? "auto" : "smooth" });
  }, [messages.length, pending, liveLength, liveStatus]);

  // O campo cresce com o texto, até o limite, e volta ao tamanho de uma linha.
  useEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 168)}px`;
  }, [draft, started]);

  const composer = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send(draft);
      }}
    >
      <div
        className={cn(
          "rounded-2xl border bg-surface shadow-sm transition-colors focus-within:border-brand",
          dictation.listening ? "border-brand" : "border-line-strong",
        )}
      >
        {dictation.listening ? (
          <p role="status" className="flex items-center gap-2 border-b border-line px-4 py-2 text-sm text-ink-2">
            <span aria-hidden className="size-2 shrink-0 animate-pulse rounded-full bg-danger" />
            <span className="font-medium text-ink">Ouvindo</span>
            <span>{clock(dictation.seconds)}</span>
            <span className="min-w-0 flex-1 truncate text-ink-3">{dictation.interim}</span>
          </p>
        ) : null}
        <div className="flex items-end gap-1.5 px-3 py-2">
          <label htmlFor="pergunta" className="sr-only">
            Pergunta ao assistente
          </label>
          <textarea
            ref={field}
            id="pergunta"
            value={draft}
            rows={started ? 1 : 2}
            disabled={Boolean(limit)}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void send(draft);
              }
              if (event.key === "Escape" && dictation.listening) dictation.stop();
            }}
            placeholder={dictation.listening ? "Pode falar. O texto aparece aqui." : "Pergunte sobre matrícula, mensalidade, FUNDEB, concorrência"}
            className="min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[15px] text-ink outline-none placeholder:truncate placeholder:text-ink-3 disabled:cursor-not-allowed"
          />
          {dictation.supported && !pending ? (
            <IconButton
              type="button"
              onClick={dictation.listening ? dictation.stop : dictation.start}
              disabled={Boolean(limit)}
              aria-pressed={dictation.listening}
              label={dictation.listening ? "Parar de ouvir" : "Ditar a pergunta"}
              className={dictation.listening ? "bg-brand-soft text-brand-strong" : "text-ink-2 hover:bg-sunken hover:text-ink"}
            >
              {dictation.listening ? <Square aria-hidden className="size-3.5 fill-current" /> : <Mic aria-hidden className="size-[18px]" />}
            </IconButton>
          ) : null}
          {/* As chaves separam os dois botões: sem elas o React reaproveita o mesmo
              elemento, o "Parar" vira "Enviar" no meio do clique e a pergunta é reenviada. */}
          {pending ? (
            <IconButton
              key="parar"
              type="button"
              onClick={() => request.current?.abort()}
              label="Parar a resposta"
              className="bg-ink text-white hover:bg-ink-2"
            >
              <Square aria-hidden className="size-3.5 fill-current" />
            </IconButton>
          ) : (
            <IconButton
              key="enviar"
              type="submit"
              disabled={draft.trim().length === 0 || Boolean(limit)}
              label="Enviar pergunta"
              className="bg-brand text-white hover:bg-brand-strong"
            >
              <ArrowUp aria-hidden className="size-4" />
            </IconButton>
          )}
        </div>
      </div>
    </form>
  );

  const alert = error || dictation.error;
  const notes = (
    <>
      {limit ? (
        <p role="status" className="mt-3 rounded-control bg-sunken px-3 py-2.5 text-sm text-ink-2">
          {limit}{" "}
          <Link href="/conta" className="font-medium text-brand-strong underline-offset-2 hover:underline">
            Ver o uso da conta
          </Link>
        </p>
      ) : alert ? (
        <p role="alert" className="mt-3 rounded-control bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {alert}
        </p>
      ) : usage && usage.percentual >= 80 ? (
        <p className="mt-2 px-1 text-sm text-ink-3">
          Você já usou {Math.round(usage.percentual)}% da franquia do assistente neste mês.{" "}
          <Link href="/conta" className="text-ink-2 underline underline-offset-2 hover:text-ink">
            Ver o uso
          </Link>
        </p>
      ) : null}
    </>
  );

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
        {notes}
        {limit || alert ? null : (
          <p className="mt-2 px-1 text-sm text-ink-3">
            Consulta o censo, o IDEB, o FUNDEB, o feed e os dados que o seu sistema enviar. Não inventa município.
            {dictation.supported ? " Se preferir, toque no microfone e fale." : ""}
          </p>
        )}
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {starters.map((item) => (
            <li key={item}>
              <button
                type="button"
                disabled={pending || Boolean(limit)}
                onClick={() => void send(item)}
                className="flex min-h-12 w-full items-center justify-between gap-4 py-2.5 text-left text-ink-2 hover:text-ink disabled:opacity-50"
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

  const streamed = live ? visibleText(live.text) : "";

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-12rem)] max-w-3xl flex-col">
      <h1 className="sr-only">Conversa com o assistente</h1>
      <div className="flex flex-1 flex-col gap-8 pb-6">
        {messages.map((message, index) =>
          message.role === "user" ? (
            <p key={index} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-brand-soft px-4 py-3 wrap-anywhere whitespace-pre-wrap text-ink">
              {message.content}
            </p>
          ) : (
            <article key={index} className="group">
              <Byline />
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
              <CopyButton text={message.content} />
              {message.follow.length > 0 && index === messages.length - 1 && !pending ? (
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {message.follow.map((item) => (
                    <li key={item}>
                      <button
                        type="button"
                        disabled={Boolean(limit)}
                        onClick={() => void send(item)}
                        className="flex min-h-11 w-full items-center justify-between gap-4 py-2 text-left text-sm text-ink-2 hover:text-ink disabled:opacity-50"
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
        {live ? (
          streamed ? (
            <article aria-busy="true">
              <Byline />
              <Answer text={streamed} />
            </article>
          ) : (
            <div role="status" className="flex items-center gap-3 text-sm text-ink-3">
              <span aria-hidden className="flex h-8 items-center gap-1 rounded-full bg-surface px-3 shadow-card">
                {[0, 1, 2].map((dot) => (
                  <span key={dot} className="size-1.5 rounded-full bg-brand" style={{ animation: `typing 1.2s ${dot * 0.15}s ease-in-out infinite` }} />
                ))}
              </span>
              {live.status || "Lendo a sua pergunta"}…
            </div>
          )
        ) : null}
        <div ref={end} />
      </div>
      <div className={cn("sticky bottom-4 bg-paper pt-2", "before:pointer-events-none before:absolute before:inset-x-0 before:-top-6 before:h-6 before:bg-gradient-to-t before:from-paper")}>
        {composer}
        {notes}
      </div>
    </div>
  );
}

/** Botão redondo só com ícone: o nome vai para o leitor de tela e aparece como dica no hover e no foco. */
function IconButton({ label, className, children, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      aria-label={label}
      className={cn(
        "group relative mb-0.5 flex size-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 pointer-coarse:size-11",
        className,
      )}
      {...props}
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute right-0 bottom-full z-10 mb-2 rounded-control bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 transition-opacity delay-300 group-hover:opacity-100 group-focus-visible:opacity-100 group-disabled:hidden"
      >
        {label}
      </span>
    </button>
  );
}

function Byline() {
  return (
    <p className="flex items-center gap-2 text-sm font-semibold text-brand-strong">
      <span aria-hidden className="flex size-6 items-center justify-center rounded-full bg-board text-chalk">
        <BrandMark className="size-3.5" />
      </span>
      Analista
    </p>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => setCopied(true));
      }}
      className="mt-3 -ml-2 inline-flex h-9 items-center gap-1.5 rounded-control px-2 text-sm text-ink-3 transition-colors hover:bg-sunken hover:text-ink"
    >
      {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
      <span aria-live="polite">{copied ? "Copiado" : "Copiar resposta"}</span>
    </button>
  );
}

/** Texto do analista: parágrafos, listas com hífen ou número e **negrito**. */
function Answer({ text }: { text: string }) {
  return (
    <div className="mt-2 flex max-w-[70ch] flex-col gap-3 wrap-anywhere text-ink">
      {text.split(/\n{2,}/).map((block, index) => {
        const lines = block.split("\n").filter((line) => line.trim());
        if (lines.length > 0 && lines.every((line) => /^\s*[-•]\s+/.test(line))) {
          return (
            <ul key={index} className="flex list-disc flex-col gap-1.5 pl-5">
              {lines.map((line, item) => (
                <li key={item}>
                  <Rich text={line.replace(/^\s*[-•]\s+/, "")} />
                </li>
              ))}
            </ul>
          );
        }
        if (lines.length > 0 && lines.every((line) => /^\s*\d+[.)]\s+/.test(line))) {
          return (
            <ol key={index} className="flex flex-col gap-1.5">
              {lines.map((line, item) => (
                <li key={item} className="flex gap-2">
                  {/* O número é desenhado aqui: o marcador padrão da lista sai com outro espaçamento nesta fonte. */}
                  <span aria-hidden className="w-5 shrink-0 text-right font-medium text-ink-3">
                    {item + 1}.
                  </span>
                  <span>
                    <Rich text={line.replace(/^\s*\d+[.)]\s+/, "")} />
                  </span>
                </li>
              ))}
            </ol>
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
