"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/cn";

const TABS = [
  { href: "/lugar", label: "Idade e matrícula" },
  { href: "/lugar/concorrentes", label: "Concorrentes" },
  { href: "/lugar/chegada", label: "Quem vai chegar" },
  { href: "/lugar/reajuste", label: "Reajuste" },
];

function LugarTabsView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Leituras do lugar" className="scroll-strip -mx-5 mb-6 px-5 lg:-mx-10 lg:px-10">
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

function LugarTabsCurrent() {
  return <LugarTabsView pathname={usePathname()} />;
}

/** Abas das leituras do lugar. Enquanto o endereço não chega, mostra as abas sem marcar nenhuma. */
export function LugarTabs() {
  return (
    <Suspense fallback={<LugarTabsView pathname={null} />}>
      <LugarTabsCurrent />
    </Suspense>
  );
}
