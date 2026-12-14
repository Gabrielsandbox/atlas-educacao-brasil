"use client";

import {
  BookOpen,
  Bookmark,
  Compass,
  Database,
  ListChecks,
  MapPin,
  Megaphone,
  MessageSquareText,
  Plug,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { cn } from "@/lib/cn";
import type { ThreadSummary } from "@/lib/data/school";

type Item = { href: string; label: string; icon: LucideIcon; also?: string[] };

/** Descubra (o dia, o mercado e as notícias) e as funções da leitura da escola. */
const FUNCTIONS: Item[] = [
  // Os recortes do mercado ficam em /mercado/*, mas pertencem à Descubra.
  { href: "/descubra", label: "Descubra", icon: Compass, also: ["/mercado"] },
  { href: "/assistente", label: "Assistente", icon: MessageSquareText, also: ["/conversas"] },
  { href: "/lugar", label: "Lugar", icon: MapPin },
  { href: "/acoes", label: "Ações", icon: ListChecks },
  { href: "/marketing", label: "Marketing", icon: Megaphone },
  { href: "/ferramentas", label: "Ferramentas", icon: Wrench },
];

/** Os sistemas da instituição e o que eles enviaram. */
const SCHOOL_DATA: Item[] = [
  { href: "/dados", label: "Dados da escola", icon: Database },
  { href: "/integracoes", label: "Integrações", icon: Plug },
];

const LIBRARY: Item[] = [
  { href: "/salvos", label: "Salvos", icon: Bookmark },
  { href: "/fontes", label: "Fontes", icon: BookOpen },
];

function isActive(pathname: string | null, item: Item): boolean {
  if (pathname === null) return false;
  return [item.href, ...(item.also ?? [])].some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

/**
 * Dica que aparece ao lado do ícone quando o menu está recolhido. Com o menu
 * aberto o nome já está escrito, então ela não existe.
 */
export function RailTip({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute left-full z-40 ml-3 hidden rounded-control bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lift transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 lg:rail:block"
    >
      {children}
    </span>
  );
}

function NavList({ items, pathname }: { items: Item[]; pathname: string | null }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => {
        const { href, label, icon: Icon } = item;
        const current = isActive(pathname, item);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              aria-label={label}
              className={cn(
                // Em tela baixa os itens ficam mais justos, para o menu caber sem rolar.
                "group relative flex h-10 items-center gap-3 rounded-control px-3 text-[15px] font-medium transition-colors [@media(max-height:720px)]:h-9 lg:rail:size-10 lg:rail:justify-center lg:rail:px-0",
                current ? "bg-board-2 text-chalk" : "text-chalk-2 hover:bg-board-2 hover:text-chalk",
              )}
            >
              {current ? <span aria-hidden className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-giz" /> : null}
              <Icon aria-hidden className="size-[18px] shrink-0" />
              <span className="truncate lg:rail:hidden">{label}</span>
              <RailTip>{label}</RailTip>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Navegação lateral. `pathname` nulo é o estado do esqueleto: nada marcado. */
export function SidebarNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Principal" className="flex flex-col gap-3 lg:rail:items-center">
      <NavList items={FUNCTIONS} pathname={pathname} />
      <span aria-hidden className="mx-3 border-t border-board-line lg:rail:mx-0 lg:rail:w-6" />
      <NavList items={SCHOOL_DATA} pathname={pathname} />
      <span aria-hidden className="mx-3 border-t border-board-line lg:rail:mx-0 lg:rail:w-6" />
      <NavList items={LIBRARY} pathname={pathname} />
    </nav>
  );
}

export function SidebarNav() {
  return <SidebarNavView pathname={usePathname()} />;
}

/**
 * Conversas recentes. A atual vem do endereço (?t=), que muda sem recarregar a tela.
 * No desktop a lista mostra só as que cabem na altura: as demais quebram para uma
 * segunda coluna, que fica fora da área visível. O menu nunca precisa rolar.
 */
export function ThreadLinks({ threads }: { threads: ThreadSummary[] }) {
  const pathname = usePathname();
  const current = useSearchParams().get("t");
  return (
    <ul className="flex flex-col lg:h-full lg:flex-wrap lg:content-start lg:overflow-hidden">
      {threads.map((thread) => {
        const on = pathname === "/assistente" && current === thread.id;
        return (
          <li key={thread.id} className="w-full">
            <Link
              href={`/assistente?t=${thread.id}`}
              aria-current={on ? "page" : undefined}
              title={thread.title}
              className={cn(
                "block truncate rounded-control px-3 py-1.5 text-sm transition-colors",
                on ? "bg-board-2 text-chalk" : "text-chalk-2 hover:bg-board-2 hover:text-chalk",
              )}
            >
              {thread.title}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
