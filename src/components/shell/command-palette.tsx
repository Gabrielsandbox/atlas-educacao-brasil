"use client";

import {
  ArrowUpRight,
  BookOpen,
  Bookmark,
  ChartNoAxesCombined,
  CornerDownLeft,
  CreditCard,
  Database,
  ListChecks,
  MapPin,
  Megaphone,
  MessageSquareText,
  Newspaper,
  Plug,
  School,
  Search,
  UserRound,
  Wrench,
  type LucideIcon,
  Compass,
  Map as MapIcon,
  MessagesSquare,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";

import { paletteSearch, type PaletteResults } from "@/lib/actions/search";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

type Command = {
  id: string;
  group: string;
  label: string;
  detail?: string;
  icon: LucideIcon;
  /** Caminho interno, ou endereço externo quando `external` é verdadeiro. */
  href: string;
  external?: boolean;
};

const PLACES: Omit<Command, "group">[] = [
  { id: "descubra", label: "Descubra", detail: "O dia, o mercado e as notícias", icon: Compass, href: "/descubra" },
  {
    id: "assistente",
    label: "Assistente",
    icon: MessageSquareText,
    href: "/assistente",
  },
  { id: "lugar", label: "Lugar", icon: MapPin, href: "/lugar" },
  { id: "acoes", label: "Ações", icon: ListChecks, href: "/acoes" },
  { id: "marketing", label: "Marketing", icon: Megaphone, href: "/marketing" },
  {
    id: "ferramentas",
    label: "Ferramentas",
    icon: Wrench,
    href: "/ferramentas",
  },
  { id: "noticias", label: "Notícias", detail: "Descubra", icon: Newspaper, href: "/descubra#noticias" },
  { id: "mapa", label: "Mapa por estado", detail: "Descubra", icon: MapIcon, href: "/descubra#mapa" },
  { id: "conversas", label: "Conversas", detail: "Assistente", icon: MessagesSquare, href: "/conversas" },
  {
    id: "mercado",
    label: "Mercado",
    detail: "Descubra",
    icon: ChartNoAxesCombined,
    href: "/descubra#mercado",
  },
  {
    id: "escola",
    label: "Minha escola",
    detail: "Mercado",
    icon: School,
    href: "/mercado/escola",
  },
  {
    id: "territorio",
    label: "Território",
    detail: "Mercado",
    icon: MapPin,
    href: "/mercado/territorio",
  },
  { id: "dados", label: "Dados da escola", icon: Database, href: "/dados" },
  { id: "integracoes", label: "Integrações", icon: Plug, href: "/integracoes" },
  { id: "salvos", label: "Salvos", icon: Bookmark, href: "/salvos" },
  { id: "fontes", label: "Fontes", icon: BookOpen, href: "/fontes" },
  {
    id: "instituicao",
    label: "Instituição",
    detail: "Ficha",
    icon: School,
    href: "/instituicao",
  },
  { id: "planos", label: "Planos", icon: CreditCard, href: "/planos" },
  { id: "conta", label: "Conta", icon: UserRound, href: "/conta" },
];

const plain = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Monta a lista do que a paleta oferece para o termo digitado. */
function buildCommands(
  query: string,
  results: PaletteResults | null,
): Command[] {
  const term = query.trim();
  if (!term) return PLACES.map((place) => ({ ...place, group: "Ir para" }));

  const commands: Command[] = [
    {
      id: "perguntar",
      group: "Assistente",
      label: `Perguntar: “${term}”`,
      icon: MessageSquareText,
      href: `/assistente?q=${encodeURIComponent(term)}`,
    },
  ];
  for (const place of PLACES) {
    if (plain(place.label).includes(plain(term)))
      commands.push({ ...place, group: "Ir para" });
  }
  for (const city of results?.cities ?? []) {
    commands.push({
      id: `cidade-${city.id}`,
      group: "Municípios",
      label: `${city.nome}, ${city.uf}`,
      detail: `${formatNumber(city.mat)} matrículas`,
      icon: MapPin,
      href: `/mercado/territorio?q=${encodeURIComponent(city.nome)}`,
    });
  }
  for (const indicator of results?.indicators ?? []) {
    commands.push({
      id: `indicador-${indicator.slug}`,
      group: "Indicadores",
      label: indicator.name,
      detail: indicator.section,
      icon: ChartNoAxesCombined,
      href: indicator.href,
    });
  }
  for (const story of results?.stories ?? []) {
    commands.push({
      id: `noticia-${story.id}`,
      group: "Notícias",
      label: story.title,
      detail: story.source,
      icon: Newspaper,
      href: story.url,
      external: true,
    });
  }
  commands.push({
    id: "busca",
    group: "Busca",
    label: `Ver todos os resultados de “${term}”`,
    icon: Search,
    href: `/busca?q=${encodeURIComponent(term)}`,
  });
  return commands;
}

/** Paleta de comandos: Ctrl K, ⌘K ou "/" de qualquer tela. Navega, busca e pergunta ao assistente. */
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PaletteResults | null>(null);
  const [active, setActive] = useState(0);
  // O rótulo do atalho depende do sistema, que só o navegador conhece.
  const mac = useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const commands = useMemo(
    () => buildCommands(query, results),
    [query, results],
  );
  const index = Math.min(active, commands.length - 1);

  function close() {
    setOpen(false);
    setQuery("");
    setResults(null);
    setActive(0);
    trigger.current?.focus();
  }

  function run(command: Command) {
    close();
    if (command.external)
      window.open(command.href, "_blank", "noopener,noreferrer");
    else router.push(command.href);
  }

  // Atalhos globais. "/" só vale fora de campos de texto.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // O alvo pode ser a janela ou o documento, que não têm closest().
      const typing =
        event.target instanceof Element &&
        event.target.closest("input, textarea, select, [contenteditable=true]");
      const shortcut =
        (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) ||
        (event.key === "/" &&
          !typing &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.altKey);
      if (shortcut) {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Busca com um pequeno atraso, e ignora a resposta de um termo que já mudou.
  useEffect(() => {
    const term = query.trim();
    if (!open || term.length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      paletteSearch(term)
        .then((found) => current && setResults(found))
        .catch(() => current && setResults(null));
    }, 180);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [open, query]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [index]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index + 1) % commands.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index - 1 + commands.length) % commands.length);
    } else if (event.key === "Enter" && commands[index]) {
      event.preventDefault();
      run(commands[index]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      // A paleta tem um campo só: o foco não sai dela enquanto está aberta.
      event.preventDefault();
    }
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="flex h-10 w-full max-w-md min-w-0 items-center gap-2.5 rounded-control border border-line bg-paper px-3 text-left text-sm text-ink-3 transition-colors hover:border-line-strong hover:text-ink-2"
      >
        <Search aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">Buscar, navegar ou perguntar</span>
        <kbd
          aria-hidden
          className="hidden h-5 items-center rounded border border-line-strong bg-surface px-1.5 font-sans text-xs text-ink-3 sm:flex"
        >
          {mac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      {/* Fora do cabeçalho: o desfoque dele prenderia a camada fixa dentro da faixa. */}
      {open
        ? createPortal(
            <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Fechar a busca"
                className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
                onClick={close}
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Buscar, navegar ou perguntar"
                className="pop-in relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-pop"
                onKeyDown={onKeyDown}
              >
                <div className="flex items-center gap-3 border-b border-line px-4">
                  <Search
                    aria-hidden
                    className="size-[18px] shrink-0 text-ink-3"
                  />
                  <input
                    ref={input}
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setActive(0);
                    }}
                    role="combobox"
                    aria-expanded="true"
                    aria-controls="paleta-lista"
                    aria-activedescendant={
                      commands[index]
                        ? `paleta-${commands[index].id}`
                        : undefined
                    }
                    aria-label="Buscar, navegar ou perguntar"
                    placeholder="Um município, um indicador, uma pergunta…"
                    autoComplete="off"
                    spellCheck={false}
                    className="h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3"
                  />
                </div>

                <div
                  ref={list}
                  id="paleta-lista"
                  role="listbox"
                  aria-label="Resultados"
                  className="max-h-[52vh] overflow-y-auto p-2"
                >
                  {commands.map((command, position) => {
                    const Icon = command.icon;
                    const selected = position === index;
                    const firstOfGroup =
                      position === 0 ||
                      commands[position - 1].group !== command.group;
                    return (
                      <div key={command.id}>
                        {firstOfGroup ? (
                          <p className="px-3 pt-3 pb-1 text-xs font-medium text-ink-3">
                            {command.group}
                          </p>
                        ) : null}
                        <div
                          id={`paleta-${command.id}`}
                          role="option"
                          aria-selected={selected}
                          onMouseMove={() => setActive(position)}
                          onClick={() => run(command)}
                          className={cn(
                            "flex h-11 cursor-pointer items-center gap-3 rounded-control px-3 text-[15px]",
                            selected ? "bg-brand-soft text-ink" : "text-ink-2",
                          )}
                        >
                          <Icon
                            aria-hidden
                            className={cn(
                              "size-[18px] shrink-0",
                              selected ? "text-brand-strong" : "text-ink-3",
                            )}
                          />
                          <span className="min-w-0 flex-1 truncate">
                            {command.label}
                          </span>
                          {command.detail ? (
                            <span className="shrink-0 text-sm text-ink-3">
                              {command.detail}
                            </span>
                          ) : null}
                          {command.external ? (
                            <ArrowUpRight
                              aria-hidden
                              className="size-4 shrink-0 text-ink-3"
                            />
                          ) : null}
                          {selected ? (
                            <CornerDownLeft
                              aria-hidden
                              className="size-4 shrink-0 text-brand-strong"
                            />
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p
                  aria-hidden
                  className="flex items-center gap-4 border-t border-line bg-paper px-4 py-2.5 text-xs text-ink-3"
                >
                  <span>↑↓ navegar</span>
                  <span>↵ abrir</span>
                  <span>esc fechar</span>
                </p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
