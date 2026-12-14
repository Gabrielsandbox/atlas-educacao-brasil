"use client";

import { ArrowUp, ArrowUpRight, BookOpen, Check, ChevronDown, Compass, Copy, Database, Gauge, MessageSquareText, Mic, Plug, Plus, Search, Square } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { useDictation } from "@/components/escola/use-dictation";
import { BrandMark } from "@/components/shell/brand";
import { MENU_ITEM, MENU_PANEL, usePopover } from "@/components/shell/use-popover";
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
  // O campo da tela inicial pergunta ao analista ou busca na base (indicadores e notícias).
  const [mode, setMode] = useState<Mode>("perguntar");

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

  const searching = !started && mode === "buscar";

  function submit() {
    const text = draft.trim();
    // Sem texto, o botão só leva o cursor ao campo.
    if (!text) {
      field.current?.focus();
      return;
    }
    if (searching) {
      dictation.stop();
      router.push(`/busca?q=${encodeURIComponent(text.slice(0, 100))}`);
      return;
    }
    void send(text);
  }

  const placeholder = dictation.listening
    ? "Pode falar. O texto aparece aqui."
    : searching
      ? "Busque um indicador ou uma notícia…"
      : started
        ? "Pergunte mais alguma coisa…"
        : "Pergunte qualquer coisa…";

  const composer = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div
        className={cn(
          "rounded-2xl border bg-surface transition-colors",
          dictation.listening ? "border-brand-strong/70" : "border-line focus-within:border-line-strong",
        )}
      >
        {dictation.listening ? (
          <p role="status" className="flex items-center gap-2 border-b border-line px-5 py-2 text-sm text-ink-2">
            <span aria-hidden className="size-2 shrink-0 animate-pulse rounded-full bg-danger" />
            <span className="font-medium text-ink">Ouvindo</span>
            <span>{clock(dictation.seconds)}</span>
            <span className="min-w-0 flex-1 truncate text-ink-3">{dictation.interim}</span>
          </p>
        ) : null}
        <label htmlFor="pergunta" className="sr-only">
          {searching ? "Busca na base" : "Pergunta ao assistente"}
        </label>
        <textarea
          ref={field}
          id="pergunta"
          value={draft}
          rows={started ? 1 : 2}
          disabled={Boolean(limit) && !searching}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
            if (event.key === "Escape" && dictation.listening) dictation.stop();
          }}
          placeholder={placeholder}
          className="block w-full resize-none bg-transparent px-5 pt-4 text-base leading-6 text-ink outline-none placeholder:truncate placeholder:text-ink-3 disabled:cursor-not-allowed"
        />
        <div className="flex items-center gap-2 px-3 pt-1.5 pb-3">
          <Starters items={starters} up={started} disabled={pending || Boolean(limit)} onPick={(item) => void send(item)} />
          {started ? null : <ModeSwitch mode={mode} onChange={setMode} />}
          <div className="ml-auto flex items-center gap-1">
            {/* No celular a linha não comporta o menu das fontes; o mesmo caminho está no pé da tela. */}
            {started ? null : (
              <div className="hidden sm:block">
                <SourcesMenu usage={usage} />
              </div>
            )}
            {dictation.supported && !pending ? (
              <IconButton
                type="button"
                onClick={dictation.listening ? dictation.stop : dictation.start}
                disabled={Boolean(limit) && !searching}
                aria-pressed={dictation.listening}
                label={dictation.listening ? "Parar de ouvir" : "Ditar a pergunta"}
                className={dictation.listening ? "bg-brand-soft text-brand-strong" : "text-ink-2 hover:bg-sunken hover:text-ink"}
              >
                {dictation.listening ? <Square aria-hidden className="size-3 fill-current" /> : <Mic aria-hidden strokeWidth={1.5} className="size-4" />}
              </IconButton>
            ) : null}
            {/* As chaves separam os dois botões: sem elas o React reaproveita o mesmo
                elemento, o "Parar" vira "Enviar" no meio do clique e a pergunta é reenviada. */}
            {pending ? (
              <IconButton key="parar" type="button" onClick={() => request.current?.abort()} label="Parar a resposta" className="bg-ink text-paper hover:bg-white">
                <Square aria-hidden className="size-3 fill-current" />
              </IconButton>
            ) : (
              <IconButton
                key="enviar"
                type="submit"
                disabled={Boolean(limit) && !searching}
                label={searching ? "Buscar" : "Enviar pergunta"}
                className="bg-ink text-paper hover:bg-white"
              >
                <ArrowUp aria-hidden strokeWidth={2.25} className="size-4" />
              </IconButton>
            )}
          </div>
        </div>
      </div>
    </form>
  );

  const alert = error || dictation.error;
  const notes = (
    <>
      {limit ? (
        <p role="status" className="mt-3 rounded-control bg-surface px-3 py-2.5 text-sm text-ink-2">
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
    // A tela inicial: a marca, a pergunta e o campo no centro, dois atalhos abaixo e os links no pé.
    // A margem negativa devolve o respiro que o layout dá às outras telas, para o pé encostar no fim.
    return (
      <div className="-mb-16 flex min-h-[calc(100dvh-4.5rem)] flex-col items-center">
        <div className="w-full max-w-[640px] pt-[max(1.5rem,9vh)]">
          <BrandMark className="mx-auto size-10 text-ink" />
          <h1 className="mt-3 text-center text-[1.625rem] leading-8 font-normal tracking-[-0.02em] text-ink text-balance">O que você quer saber?</h1>
          <div className="mt-10">{composer}</div>
          {notes}
          <ul className="mt-[38px] grid gap-3 sm:grid-cols-2">
            <li>
              <Link href="/descubra" className="promo promo-bright">
                <span className="flex items-center gap-2 text-sm leading-5 font-medium text-white">
                  <Compass aria-hidden strokeWidth={1.5} className="size-[18px] shrink-0" />
                  Descubra o que mudou hoje
                </span>
                <span className="mt-1 block text-xs leading-4 text-[#bcd9db]">O mercado, o mapa por estado e as notícias da educação, lidos para a sua escola.</span>
              </Link>
            </li>
            <li>
              <Link href="/integracoes" className="promo promo-deep">
                <span className="flex items-center gap-2.5 text-sm leading-5 font-medium text-white">
                  <Plug aria-hidden strokeWidth={1.5} className="size-[18px] shrink-0" />
                  <span className="min-w-0 flex-1">Ligue o sistema da sua instituição</span>
                  <span className="shrink-0 rounded-[5px] bg-brand-soft px-1.5 py-0.5 text-[11px] leading-[14px] font-medium tracking-wide text-[#4e99a3]">NOVO</span>
                </span>
                <span className="mt-1 block text-xs leading-4 text-[#b6bdbe]">Turmas, matrículas e cobranças entram na conversa, sem nenhum dado pessoal.</span>
              </Link>
            </li>
          </ul>
        </div>
        <p className="mt-auto pt-10 pb-3.5 text-xs leading-4 text-[#8791a0]">
          <Link href="/fontes" className="underline underline-offset-2 hover:text-ink">
            Fontes dos dados
          </Link>
          <span aria-hidden> · </span>
          <Link href="/conta" className="underline underline-offset-2 hover:text-ink">
            Uso do assistente
          </Link>
        </p>
      </div>
    );
  }

  const streamed = live ? visibleText(live.text) : "";

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8.5rem)] max-w-3xl flex-col pt-4">
      <h1 className="sr-only">Conversa com o assistente</h1>
      <div className="flex flex-1 flex-col gap-8 pb-6">
        {messages.map((message, index) =>
          message.role === "user" ? (
            <p key={index} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-surface px-4 py-3 wrap-anywhere whitespace-pre-wrap text-ink">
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
              <span aria-hidden className="flex h-8 items-center gap-1 rounded-full bg-surface px-3">
                {[0, 1, 2].map((dot) => (
                  <span key={dot} className="size-1.5 rounded-full bg-brand-strong" style={{ animation: `typing 1.2s ${dot * 0.15}s ease-in-out infinite` }} />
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

type Mode = "perguntar" | "buscar";

const MODES: { id: Mode; label: string; icon: typeof Search }[] = [
  { id: "perguntar", label: "Perguntar", icon: MessageSquareText },
  { id: "buscar", label: "Buscar", icon: Search },
];

/** O que o campo faz: pergunta ao analista ou busca indicadores e notícias na base. */
function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return (
    <div role="group" aria-label="O que o campo faz" className="flex h-9 items-center rounded-full bg-well p-[3px]">
      {MODES.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={mode === id}
          onClick={() => onChange(id)}
          className={cn(
            "flex h-[30px] items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors",
            mode === id ? "bg-surface text-ink ring-1 ring-line" : "text-ink-2 hover:text-ink",
          )}
        >
          <Icon aria-hidden strokeWidth={1.5} className="size-3.5 shrink-0" />
          {label}
        </button>
      ))}
    </div>
  );
}

/** O "+" do campo: as perguntas de partida, escritas a partir da leitura desta escola. */
/** Na conversa o campo fica no pé da tela, então a lista abre para cima (`up`). */
function Starters({ items, up, disabled, onPick }: { items: string[]; up: boolean; disabled: boolean; onPick: (item: string) => void }) {
  const { open, setOpen, root, trigger, panel } = usePopover();
  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Perguntas sugeridas"
        title={open ? undefined : "Perguntas sugeridas"}
        onClick={() => setOpen((value) => !value)}
        className={cn("flex size-8 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-sunken hover:text-ink", open && "bg-sunken text-ink")}
      >
        <Plus aria-hidden strokeWidth={1.5} className={cn("size-[18px] transition-transform", open && "rotate-45")} />
      </button>
      {open ? (
        <div ref={panel} role="menu" aria-label="Perguntas sugeridas" className={cn(MENU_PANEL, "left-0 w-[min(26rem,calc(100vw-3rem))]", up ? "bottom-full mb-2" : "top-full mt-2")}>
          <p className="px-2.5 pt-1.5 pb-1 text-xs text-ink-3">Comece por uma pergunta da sua escola</p>
          {items.map((item) => (
            <button
              key={item}
              type="button"
              role="menuitem"
              disabled={disabled}
              onClick={() => {
                setOpen(false);
                onPick(item);
              }}
              className={cn(MENU_ITEM, "h-auto min-h-9 items-start py-2 leading-5 disabled:opacity-50")}
            >
              <span className="min-w-0 flex-1">{item}</span>
              <ArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** De onde o analista responde, com o caminho para cada base e para o uso da conta. */
function SourcesMenu({ usage }: { usage: UsageSummary | null }) {
  const { open, setOpen, root, trigger, panel } = usePopover();
  const close = () => setOpen(false);
  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={cn("flex h-8 items-center gap-1 rounded-full pr-2 pl-3 text-sm font-medium text-ink-2 transition-colors hover:bg-sunken hover:text-ink", open && "bg-sunken text-ink")}
      >
        Fontes
        <ChevronDown aria-hidden strokeWidth={1.5} className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <div ref={panel} role="menu" aria-label="De onde o analista responde" className={cn(MENU_PANEL, "top-full right-0 mt-2 w-72")}>
          <p className="px-2.5 pt-1.5 pb-1 text-xs text-ink-3">O analista responde a partir de</p>
          <Link href="/fontes" role="menuitem" onClick={close} className={MENU_ITEM}>
            <BookOpen aria-hidden strokeWidth={1.5} className="size-4 shrink-0 text-ink-3" />
            Censo, IDEB, FUNDEB e IBGE
          </Link>
          <Link href="/descubra#noticias" role="menuitem" onClick={close} className={MENU_ITEM}>
            <Compass aria-hidden strokeWidth={1.5} className="size-4 shrink-0 text-ink-3" />
            Notícias do dia
          </Link>
          <Link href="/dados" role="menuitem" onClick={close} className={MENU_ITEM}>
            <Database aria-hidden strokeWidth={1.5} className="size-4 shrink-0 text-ink-3" />
            Dados do seu sistema
          </Link>
          <div className="mt-1.5 border-t border-line pt-1.5">
            <Link href="/conta" role="menuitem" onClick={close} className={MENU_ITEM}>
              <Gauge aria-hidden strokeWidth={1.5} className="size-4 shrink-0 text-ink-3" />
              <span className="min-w-0 flex-1">Uso do assistente</span>
              {usage ? <span className="text-xs text-ink-3">{Math.round(usage.percentual)}% do mês</span> : null}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Botão redondo só com ícone: o nome vai para o leitor de tela e aparece como dica no hover e no foco. */
function IconButton({ label, className, children, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      aria-label={label}
      className={cn(
        "group relative flex size-8 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 pointer-coarse:size-10",
        className,
      )}
      {...props}
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute right-0 bottom-full z-10 mb-2 rounded-md bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-paper opacity-0 transition-opacity delay-300 group-hover:opacity-100 group-focus-visible:opacity-100 group-disabled:hidden"
      >
        {label}
      </span>
    </button>
  );
}

function Byline() {
  return (
    <p className="flex items-center gap-2 text-sm font-semibold text-brand-strong">
      <span aria-hidden className="flex size-6 items-center justify-center rounded-full border border-line bg-surface text-ink">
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
