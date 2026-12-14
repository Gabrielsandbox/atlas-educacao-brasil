"use client";

import {
  BookOpen,
  Bookmark,
  ChartNoAxesCombined,
  Database,
  ListChecks,
  MapPin,
  Megaphone,
  MessageSquareText,
  Newspaper,
  Plug,
  Sun,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { cn } from "@/lib/cn";
import type { ThreadSummary } from "@/lib/data/school";
import { SECTIONS } from "@/lib/market/sections";

type Item = { href: string; label: string; icon: LucideIcon; children?: { href: string; label: string }[] };

/** A tela do dia e as sete funções da leitura da escola, na ordem do protótipo. */
const FUNCTIONS: Item[] = [
  { href: "/hoje", label: "Hoje", icon: Sun },
  { href: "/assistente", label: "Assistente", icon: MessageSquareText },
  { href: "/lugar", label: "Lugar", icon: MapPin },
  { href: "/acoes", label: "Ações", icon: ListChecks },
  { href: "/marketing", label: "Marketing", icon: Megaphone },
  { href: "/ferramentas", label: "Ferramentas", icon: Wrench },
  { href: "/feed", label: "Feed", icon: Newspaper },
  {
    href: "/mercado",
    label: "Mercado",
    icon: ChartNoAxesCombined,
    children: [
      { href: "/mercado/escola", label: "Minha escola" },
      ...SECTIONS.map((section) => ({ href: `/mercado/${section.slug}`, label: section.label })),
    ],
  },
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

function isActive(pathname: string | null, href: string, exact = false): boolean {
  if (pathname === null) return false;
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({ items, pathname }: { items: Item[]; pathname: string | null }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map(({ href, label, icon: Icon, children }) => {
        const open = isActive(pathname, href);
        const current = isActive(pathname, href, Boolean(children));
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "relative flex h-10 items-center gap-3 rounded-control px-3 text-[15px] font-medium transition-colors",
                current || (open && children) ? "bg-board-2 text-chalk" : "text-chalk-2 hover:bg-board-2 hover:text-chalk",
              )}
            >
              {current ? <span aria-hidden className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-giz" /> : null}
              <Icon aria-hidden className="size-[18px]" />
              {label}
            </Link>
            {/* Os recortes do Mercado só abrem dentro do Mercado, para a lista não tomar a barra. */}
            {children && open ? (
              <ul className="mt-1 mb-2 ml-[21px] flex flex-col border-l border-board-line">
                {children.map((child) => {
                  const childCurrent = isActive(pathname, child.href);
                  return (
                    <li key={child.href}>
                      <Link
                        href={child.href}
                        aria-current={childCurrent ? "page" : undefined}
                        className={cn(
                          "-ml-px flex h-8 items-center border-l pl-4 text-sm transition-colors",
                          childCurrent ? "border-giz font-medium text-chalk" : "border-transparent text-chalk-2 hover:text-chalk",
                        )}
                      >
                        {child.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Navegação lateral. `pathname` nulo é o estado do esqueleto: nada marcado. */
export function SidebarNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Principal" className="flex flex-col gap-5">
      <NavList items={FUNCTIONS} pathname={pathname} />
      <NavList items={SCHOOL_DATA} pathname={pathname} />
      <NavList items={LIBRARY} pathname={pathname} />
    </nav>
  );
}

export function SidebarNav() {
  return <SidebarNavView pathname={usePathname()} />;
}

/** Conversas recentes. A atual vem do endereço (?t=), que muda sem recarregar a tela. */
export function ThreadLinks({ threads }: { threads: ThreadSummary[] }) {
  const pathname = usePathname();
  const current = useSearchParams().get("t");
  return (
    <ul className="flex flex-col">
      {threads.map((thread) => {
        const on = pathname === "/assistente" && current === thread.id;
        return (
          <li key={thread.id}>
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
