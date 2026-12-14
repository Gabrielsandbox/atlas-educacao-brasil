import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LineChart, ListChecks, MapPin, Megaphone, MessageSquare, Newspaper, PenLine, Wrench, X } from "lucide-react";
import { UserButton } from "@/lib/auth/gates";
import { useSchool } from "@/lib/school";
import { spineLine } from "@/lib/lugar";
import { Ask } from "@/components/shell/ask";
import { readThreads, subscribeThreads, type Thread } from "@/lib/threads";

const nav = [
  { id: "chat", to: "/chat", label: "Assistente", icon: MessageSquare },
  { id: "lugar", to: "/lugar", label: "Lugar", icon: MapPin },
  { id: "acoes", to: "/acoes", label: "Ações", icon: ListChecks },
  { id: "marketing", to: "/marketing", label: "Marketing", icon: Megaphone },
  { id: "ferramentas", to: "/ferramentas", label: "Ferramentas", icon: Wrench },
  { id: "feed", to: "/feed", label: "Feed", icon: Newspaper },
  { id: "mercado", to: "/atlas", label: "Mercado", icon: LineChart },
] as const;

export function AppShell({
  current,
  threadId,
  dock,
  children,
}: {
  current: (typeof nav)[number]["id"];
  threadId?: string;
  dock?: ReactNode;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const school = useSchool();
  const [open, setOpen] = useState(false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const memory = school.memory;
  const line = school.place ? spineLine(school.place) : "";

  useEffect(() => {
    const pull = () => setThreads(readThreads());
    pull();
    return subscribeThreads(pull);
  }, []);

  const rail = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pt-4">
        <Link to="/chat" search={{ t: undefined, q: undefined }} className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-md bg-accent text-sm font-semibold text-bg">A</span>
          <span className="text-sm font-semibold tracking-tight">Atlas</span>
        </Link>
        <button type="button" className="grid size-11 place-items-center text-muted md:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
          <X className="size-4" />
        </button>
      </div>

      <div className="px-3 pt-4">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            void navigate({ to: "/chat", search: { t: undefined, q: undefined } });
          }}
          className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-line bg-bg px-3 text-sm text-fg"
        >
          <PenLine className="size-4 text-accent" strokeWidth={1.75} />
          Nova conversa
        </button>
      </div>

      <nav className="mt-3 flex flex-col gap-0.5 px-3" aria-label="Funções">
        {nav.map((item) => {
          const on = item.id === current;
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              to={item.to}
              onClick={() => setOpen(false)}
              aria-current={on ? "page" : undefined}
              className={
                "flex min-h-11 items-center gap-2.5 rounded-lg border-l-2 px-2.5 text-sm " +
                (on ? "border-accent bg-raised text-fg" : "border-transparent text-muted hover:bg-bg hover:text-fg")
              }
            >
              <Icon className="size-4" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {memory.turns > 0 ? (
          <div className="mb-5">
            <p className="px-2 font-mono text-xs tracking-wide text-faint">Dossiê</p>
            <ul className="mt-1 space-y-1 px-2">
              {memory.facts.slice(0, 4).map((fact) => (
                <li key={fact} className="text-xs leading-5 text-muted">
                  {fact}
                </li>
              ))}
              {memory.priorities.slice(0, 2).map((item) => (
                <li key={item} className="text-xs leading-5 text-fg">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <p className="px-2 font-mono text-xs tracking-wide text-faint">Conversas</p>
        <ul className="mt-1">
          {threads.length === 0 ? (
            <li className="px-2 py-2 text-sm text-faint">As suas perguntas ficam aqui.</li>
          ) : (
            threads.map((thread) => (
              <li key={thread.id}>
                <Link
                  to="/chat"
                  search={{ t: thread.id, q: undefined }}
                  onClick={() => setOpen(false)}
                  className={
                    "block truncate rounded-lg px-2 py-2 text-sm " +
                    (thread.id === threadId ? "bg-raised text-fg" : "text-muted hover:bg-bg hover:text-fg")
                  }
                >
                  {thread.title}
                </Link>
              </li>
            ))
          )}
        </ul>
      </div>

      <div className="border-t border-line px-3 py-3">
        <UserButton />
        <Link to="/conta" className="mt-1 block px-1 text-xs text-faint hover:text-fg">
          Instituição
        </Link>
        <Link to="/planos" className="mt-1 block px-1 text-xs text-faint hover:text-fg">
          Planos
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh bg-bg text-fg">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-surface md:block">{rail}</aside>
      {open ? (
        <div className="fixed inset-0 z-30 md:hidden">
          <button type="button" className="absolute inset-0 bg-bg/70" aria-label="Fechar" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 border-r border-line bg-surface">{rail}</aside>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center border-b border-line px-3 md:hidden">
          <button type="button" className="min-h-11 px-2 text-sm text-muted" onClick={() => setOpen(true)}>
            Menu
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {line ? (
            <div className="border-b border-line px-4 py-3 md:px-6">
              <p className="text-sm leading-relaxed">{line}</p>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                <Link to="/lugar" className="text-sm text-muted hover:text-fg">
                  Lugar
                </Link>
                <Link to="/acoes" className="text-sm text-muted hover:text-fg">
                  Ações
                </Link>
                <Link to="/marketing" className="text-sm text-muted hover:text-fg">
                  Marketing
                </Link>
                <Link to="/ferramentas" className="text-sm text-muted hover:text-fg">
                  Ferramentas
                </Link>
                <Link to="/feed" className="text-sm text-muted hover:text-fg">
                  Feed
                </Link>
                <Link to="/atlas" className="text-sm text-muted hover:text-fg">
                  Mercado
                </Link>
                <Ask q={`Na minha escola, ${line} O que eu faço com isso?`}>Perguntar</Ask>
              </p>
            </div>
          ) : null}
          {children}
        </div>
        {dock}
      </div>
    </div>
  );
}
