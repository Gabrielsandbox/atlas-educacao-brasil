"use client";

import {
  BookOpen,
  Compass,
  Database,
  Ellipsis,
  ListChecks,
  MapPin,
  Megaphone,
  Plug,
  Plus,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { MENU_ITEM, MENU_PANEL, usePopover } from "@/components/shell/use-popover";
import { cn } from "@/lib/cn";
import type { ThreadSummary } from "@/lib/data/school";

type Item = { href: string; label: string; icon: LucideIcon; also?: string[] };

/** O que fica à vista no menu: Descubra (o dia, o mercado e as notícias) e as duas primeiras leituras da escola. */
const MAIN: Item[] = [
  // Os recortes do mercado ficam em /mercado/*, mas pertencem à Descubra.
  { href: "/descubra", label: "Descubra", icon: Compass, also: ["/mercado"] },
  { href: "/lugar", label: "Lugar", icon: MapPin },
  { href: "/acoes", label: "Ações", icon: ListChecks },
];

/** O que abre em "Mais": as outras funções da leitura, os sistemas da instituição e as fontes. */
const MORE: Item[] = [
  { href: "/marketing", label: "Marketing", icon: Megaphone },
  { href: "/ferramentas", label: "Ferramentas", icon: Wrench },
  { href: "/dados", label: "Dados da escola", icon: Database },
  { href: "/integracoes", label: "Integrações", icon: Plug },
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
      className="pointer-events-none absolute left-full z-40 ml-3 hidden rounded-md bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-paper opacity-0 shadow-lift transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 lg:rail:block"
    >
      {children}
    </span>
  );
}

/** Linha do menu: ícone fino e nome, sem fundo em repouso. Recolhida, vira um quadrado só com o ícone. */
export const NAV_ROW =
  "group relative flex h-8 w-full items-center gap-2.5 rounded-md px-3 text-left text-sm text-chalk transition-colors hover:bg-board-2 pointer-coarse:h-11 lg:rail:size-9 lg:rail:justify-center lg:rail:px-0";

function NavLink({ item, pathname }: { item: Item; pathname: string | null }) {
  const { href, label, icon: Icon } = item;
  const current = isActive(pathname, item);
  return (
    <li>
      <Link href={href} aria-current={current ? "page" : undefined} aria-label={label} className={cn(NAV_ROW, current && "bg-board-2 font-medium")}>
        <Icon aria-hidden strokeWidth={1.5} className="size-4 shrink-0" />
        <span className="truncate lg:rail:hidden">{label}</span>
        <RailTip>{label}</RailTip>
      </Link>
    </li>
  );
}

/** "Mais": as telas que não cabem na lista principal. Fica marcado quando a tela atual é uma delas. */
function MoreMenu({ pathname }: { pathname: string | null }) {
  const { open, setOpen, root, trigger, panel } = usePopover<HTMLLIElement>();
  const inside = MORE.some((item) => isActive(pathname, item));
  return (
    <li ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Mais telas"
        onClick={() => setOpen((value) => !value)}
        className={cn(NAV_ROW, (open || inside) && "bg-board-2", inside && "font-medium")}
      >
        <Ellipsis aria-hidden strokeWidth={1.5} className="size-4 shrink-0" />
        <span className="truncate lg:rail:hidden">Mais</span>
        {open ? null : <RailTip>Mais</RailTip>}
      </button>
      {open ? (
        <div ref={panel} role="menu" aria-label="Mais telas" className={cn(MENU_PANEL, "top-full left-0 mt-1 lg:rail:top-0 lg:rail:left-full lg:rail:mt-0 lg:rail:ml-2")}>
          {MORE.map((item) => {
            const Icon = item.icon;
            const current = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                role="menuitem"
                aria-current={current ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn(MENU_ITEM, current && "bg-sunken font-medium")}
              >
                <Icon aria-hidden strokeWidth={1.5} className="size-4 shrink-0 text-ink-3" />
                {item.label}
              </Link>
            );
          })}
        </div>
      ) : null}
    </li>
  );
}

/** Navegação lateral. `pathname` nulo é o estado do esqueleto: nada marcado. */
export function SidebarNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Principal" className="shrink-0 px-2 pt-2 lg:rail:px-0">
      <ul className="flex flex-col gap-px lg:rail:items-center lg:rail:gap-1">
        <li>
          <Link href="/assistente" aria-label="Nova conversa" className={NAV_ROW}>
            <Plus aria-hidden strokeWidth={1.5} className="size-4 shrink-0" />
            <span className="truncate lg:rail:hidden">Nova conversa</span>
            <RailTip>Nova conversa</RailTip>
          </Link>
        </li>
        {MAIN.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
        <MoreMenu pathname={pathname} />
      </ul>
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
                "block truncate rounded-md px-3 py-1.5 text-sm transition-colors pointer-coarse:py-3",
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
