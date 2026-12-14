"use client";

import { BookOpen, Bookmark, ChartNoAxesCombined, Newspaper, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";
import { SECTIONS } from "@/lib/market/sections";

type Item = { href: string; label: string; icon: LucideIcon; children?: { href: string; label: string }[] };

export const NAV_ITEMS: Item[] = [
  { href: "/", label: "Feed", icon: Newspaper },
  {
    href: "/mercado",
    label: "Mercado",
    icon: ChartNoAxesCombined,
    children: SECTIONS.map((section) => ({ href: `/mercado/${section.slug}`, label: section.label })),
  },
  { href: "/salvos", label: "Salvos", icon: Bookmark },
  { href: "/fontes", label: "Fontes", icon: BookOpen },
];

function isActive(pathname: string | null, href: string, exact = false): boolean {
  if (pathname === null) return false;
  if (href === "/" || exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Navegação lateral. `pathname` nulo é o estado do esqueleto: nada marcado. */
export function SidebarNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Principal" className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon, children }) => {
        const sectionOpen = isActive(pathname, href);
        const current = isActive(pathname, href, Boolean(children));
        return (
          <div key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "relative flex h-10 items-center gap-3 rounded-control px-3 text-[15px] font-medium transition-colors",
                current ? "bg-board-2 text-chalk" : "text-chalk-2 hover:bg-board-2 hover:text-chalk",
              )}
            >
              {current ? <span aria-hidden className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-giz" /> : null}
              <Icon aria-hidden className="size-[18px]" />
              {label}
            </Link>
            {children ? (
              <ul className="mt-1 mb-2 ml-[21px] flex flex-col border-l border-board-line">
                {children.map((child) => {
                  const childCurrent = sectionOpen && isActive(pathname, child.href);
                  return (
                    <li key={child.href}>
                      <Link
                        href={child.href}
                        aria-current={childCurrent ? "page" : undefined}
                        className={cn(
                          "-ml-px flex h-8 items-center border-l pl-4 text-sm transition-colors",
                          childCurrent
                            ? "border-giz font-medium text-chalk"
                            : "border-transparent text-chalk-2 hover:text-chalk",
                        )}
                      >
                        {child.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

export function SidebarNav() {
  return <SidebarNavView pathname={usePathname()} />;
}

/** Barra inferior do celular: os quatro destinos principais. */
export function MobileNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const current = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium",
              current ? "text-brand-strong" : "text-ink-3",
            )}
          >
            <Icon aria-hidden className="size-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav() {
  return <MobileNavView pathname={usePathname()} />;
}
