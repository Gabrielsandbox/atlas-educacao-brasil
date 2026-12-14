"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";
import { SECTIONS } from "@/lib/market/sections";

const TABS = [{ href: "/descubra#mercado", label: "Descubra" }, { href: "/mercado/escola", label: "Minha escola" }, ...SECTIONS.map((s) => ({ href: `/mercado/${s.slug}`, label: s.label }))];

/** Abas dos recortes do Mercado. A primeira volta para a seção Mercado da Descubra. */
export function SectionTabsView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Recortes do mercado" className="scroll-strip -mx-5 mb-6 px-5 lg:-mx-10 lg:px-10">
      <ul className="flex w-max gap-1 border-b border-line">
        {TABS.map((tab) => {
          const current = pathname === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-10 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap",
                  current ? "border-brand text-ink" : "border-transparent text-ink-2 hover:text-ink",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SectionTabs() {
  return <SectionTabsView pathname={usePathname()} />;
}
