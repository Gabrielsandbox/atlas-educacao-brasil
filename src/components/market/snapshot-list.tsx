import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { Sparkline } from "@/components/charts/static-charts";
import type { SnapshotItem } from "@/lib/market/snapshot";

/** Lista de recortes do mercado: um número por linha, com link para o detalhe. */
export function SnapshotList({ items, showTerritory = false }: { items: SnapshotItem[]; showTerritory?: boolean }) {
  return (
    <ul className="flex flex-col">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="group flex items-center gap-3 rounded-control px-3 py-3 hover:bg-paper">
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-ink-2">{item.label}</span>
              <span className="block text-lg leading-tight font-semibold text-ink">{item.value}</span>
              <span className="block truncate text-sm text-ink-3">{item.detail}</span>
            </span>
            {item.trend.length > 1 ? <Sparkline values={item.trend} /> : null}
            <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-3 group-hover:text-ink" />
          </Link>
        </li>
      ))}
      {showTerritory ? (
        <li>
          <Link href="/mercado/territorio" className="group flex items-center gap-3 rounded-control px-3 py-3 hover:bg-paper">
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-ink-2">Território</span>
              <span className="block font-semibold text-ink">Matrículas e IDEB por estado</span>
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-3 group-hover:text-ink" />
          </Link>
        </li>
      ) : null}
    </ul>
  );
}
