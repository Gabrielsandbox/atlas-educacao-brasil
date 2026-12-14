import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUp } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { useSchool } from "@/lib/school";
import { askAtlas } from "@/lib/agent.functions";
import { readThreads, writeThreads, type ChatMessage, type Thread } from "@/lib/threads";

const fallback = [
  "A matrícula da básica caiu. O que eu faço com a minha escola este ano?",
  "Posso mexer na mensalidade sem saber o que o censo diz do meu segmento?",
  "O que saiu no mercado de educação esta semana, na minha cidade?",
];

function splitReply(text: string) {
  const sources = text.match(/^Fontes:\s*(.+)$/m)?.[1].split(",").map((item) => item.trim()).filter(Boolean) ?? [];
  const follow = text.match(/^Seguir:\s*(.+)$/m)?.[1].split("|").map((item) => item.trim()).filter(Boolean) ?? [];
  const content = text
    .replace(/^Fontes:.*$/m, "")
    .replace(/^Seguir:.*$/m, "")
    .replace(/\n---\s*$/m, "")
    .trim();
  return { content, sources, follow };
}

export function ChatScreen({ threadId, question }: { threadId?: string; question?: string }) {
  const navigate = useNavigate();
  const school = useSchool();
  const [thread, setThread] = useState<Thread | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const started = Boolean(thread && thread.messages.length > 0);
  const sent = useRef("");
  const starters = [
    school.place ? `Na minha escola, ${school.place.cityLabel}. O que a demografia muda este ano?` : fallback[0],
    school.actions[0] ? `${school.actions[0].title}. Como eu faço isso na prática?` : fallback[1],
    school.plan ? `A frase do meu anúncio é: ${school.plan.say} Fecha com o censo?` : fallback[2],
  ];

  useEffect(() => {
    if (!question || threadId || sent.current === question) return;
    sent.current = question;
    void send(question);
  }, [question, threadId]);

  useEffect(() => {
    if (!threadId) {
      if (!question) setThread(null);
      return;
    }
    setThread(readThreads().find((item) => item.id === threadId) ?? null);
  }, [threadId]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length, pending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    setDraft("");
    setError("");
    const current = thread ?? {
      id: crypto.randomUUID(),
      title: content.slice(0, 52),
      updatedAt: new Date().toISOString(),
      messages: [],
    };
    const userMessage: ChatMessage = { role: "user", content, sources: [], follow: [] };
    const nextMessages = [...current.messages, userMessage];
    const next: Thread = { ...current, title: current.messages.length ? current.title : content.slice(0, 52), updatedAt: new Date().toISOString(), messages: nextMessages };
    const stored = [next, ...readThreads().filter((item) => item.id !== next.id)];
    writeThreads(stored);
    setThread(next);
    if (next.id !== threadId) void navigate({ to: "/chat", search: { t: next.id, q: undefined } });
    setPending(true);
    try {
      const reply = await askAtlas({
        data: nextMessages.map((message) => ({ role: message.role, content: message.content })),
      });
      if (reply.memory) {
        window.dispatchEvent(new CustomEvent("atlas-memory", { detail: reply.memory }));
      }
      const parsed = splitReply(reply.text);
      const done: Thread = {
        ...next,
        updatedAt: new Date().toISOString(),
        messages: [...nextMessages, { role: "assistant", ...parsed }],
      };
      writeThreads([done, ...readThreads().filter((item) => item.id !== done.id)]);
      setThread(done);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "O analista não respondeu.");
    } finally {
      setPending(false);
    }
  }

  const composer = (
    <Composer
      value={draft}
      pending={pending}
      onChange={setDraft}
      onSend={() => void send(draft)}
      docked={started}
    />
  );

  return (
    <AppShell current="chat" threadId={thread?.id} dock={started ? composer : null}>
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 md:px-6">
        {!started ? (
          <div className="flex flex-1 flex-col items-center justify-center py-16">
            <p className="font-mono text-xs text-faint">Para quem dirige a escola</p>
            <h1 className="mt-3 max-w-lg text-center text-3xl font-semibold tracking-tight md:text-4xl">
              O que muda a matrícula da sua escola.
            </h1>
            <p className="mt-3 max-w-md text-center text-sm leading-relaxed text-muted">
              Censo, IDEB, FUNDEB e a edição. O que você contar sobre a sua escola fica no dossiê e muda a próxima resposta.
            </p>
            <div className="mt-8 w-full">{composer}</div>
            <ul className="mt-2 w-full border-t border-line">
              {starters.map((item) => (
                <li key={item} className="border-b border-line">
                  <button
                    type="button"
                    onClick={() => void send(item)}
                    className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left text-sm text-muted hover:text-fg"
                  >
                    <span>{item}</span>
                    <ArrowUp className="size-4 shrink-0 rotate-45 text-faint" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex flex-col gap-8 py-8">
            {thread?.messages.map((message, index) =>
              message.role === "user" ? (
                <p key={index} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-raised px-4 py-3 text-sm leading-relaxed">
                  {message.content}
                </p>
              ) : (
                <article key={index}>
                  <p className="font-mono text-xs text-accent">Atlas</p>
                  <Answer text={message.content} />
                  {message.sources.length > 0 ? (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {message.sources.map((source) => (
                        <li key={source} className="rounded-full border border-line px-2.5 py-1 font-mono text-xs text-muted">
                          {source}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {message.follow.length > 0 ? (
                    <div className="mt-4 border-t border-line">
                      {message.follow.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => void send(item)}
                          className="flex min-h-11 w-full items-center justify-between border-b border-line text-left text-sm text-muted hover:text-fg"
                        >
                          {item}
                          <ArrowUp className="size-3.5 rotate-45 text-faint" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </article>
              ),
            )}
            {pending ? <p className="font-mono text-xs text-faint">Consultando o censo e a edição…</p> : null}
            {error ? <p className="text-sm text-negative">{error}</p> : null}
            <div ref={end} />
          </div>
        )}
      </div>
    </AppShell>
  );
}

function Composer({
  value,
  pending,
  docked,
  onChange,
  onSend,
}: {
  value: string;
  pending: boolean;
  docked: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
}) {
  return (
    <form
      className={docked ? "border-t border-line bg-bg px-4 py-3 md:px-6" : ""}
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <div className={"mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-line bg-surface px-3 py-2 " + (docked ? "" : "")}>
        <textarea
          value={value}
          rows={docked ? 1 : 2}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSend();
            }
          }}
          placeholder="Pergunte sobre matrícula, mensalidade, FUNDEB, concorrência"
          className="max-h-40 min-h-11 flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-faint"
        />
        <button
          type="submit"
          disabled={pending || value.trim().length === 0}
          aria-label="Enviar"
          className="mb-1 grid size-9 place-items-center rounded-full bg-fg text-bg disabled:opacity-30"
        >
          <ArrowUp className="size-4" />
        </button>
      </div>
      {docked ? null : (
        <p className="mx-auto mt-2 max-w-3xl px-1 text-xs text-faint">Consulta o censo, o IDEB, o FUNDEB e o feed. Não inventa município.</p>
      )}
    </form>
  );
}

function Answer({ text }: { text: string }) {
  return (
    <div className="mt-2 space-y-3 text-sm leading-relaxed">
      {text.split(/\n{2,}/).map((block, index) => {
        const lines = block.split("\n").filter(Boolean);
        if (lines.every((line) => line.trim().startsWith("- "))) {
          return (
            <ul key={index} className="space-y-1.5 pl-4">
              {lines.map((line) => (
                <li key={line} className="list-disc">
                  <Rich text={line.replace(/^\s*-\s*/, "")} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index}>
            <Rich text={block} />
          </p>
        );
      })}
    </div>
  );
}

function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}
