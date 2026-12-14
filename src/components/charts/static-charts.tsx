// Gráficos que não precisam de JavaScript no navegador: barras em HTML e SVG.

import { cn } from "@/lib/cn";

export type BarListRow = { label: string; detail?: string; value: number; display: string };

/** Lista de barras horizontais, do maior para o menor na ordem recebida. */
export function BarList({ rows, max, color = "var(--color-series-1)" }: { rows: BarListRow[]; max?: number; color?: string }) {
  const scale = max ?? Math.max(...rows.map((row) => row.value), 0);
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.label} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm">
          <span className="truncate text-ink" title={row.detail}>
            {row.label}
          </span>
          <span className="h-3 rounded-r-[4px] bg-sunken">
            <span
              className="block h-full rounded-r-[4px]"
              style={{ width: `${scale > 0 ? Math.max((row.value / scale) * 100, 0.5) : 0}%`, background: color }}
            />
          </span>
          <span className="text-right font-medium text-ink">{row.display}</span>
        </li>
      ))}
    </ul>
  );
}

export type SplitSegment = { label: string; value: number; display: string; color: string };

/** Uma barra única dividida em partes de um todo, com cada parte nomeada abaixo. */
export function SplitBar({ segments }: { segments: SplitSegment[] }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  return (
    <div>
      <div className="flex h-9 gap-0.5 overflow-hidden rounded-[4px]" role="img" aria-label={segments.map((s) => `${s.label}: ${s.display}`).join(", ")}>
        {segments.map((segment) => (
          <span
            key={segment.label}
            style={{ width: `${total > 0 ? (segment.value / total) * 100 : 0}%`, background: segment.color }}
          />
        ))}
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-baseline gap-2">
            <span aria-hidden className="size-2.5 translate-y-px rounded-sm" style={{ background: segment.color }} />
            <dt className="text-ink-2">{segment.label}</dt>
            <dd className="font-semibold text-ink">{segment.display}</dd>
            <dd className="text-ink-3">{total > 0 ? `${((segment.value / total) * 100).toFixed(1).replace(".", ",")}%` : ""}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export type BulletRow = { label: string; previous?: number; current: number; target?: number; currentDisplay: string };

/**
 * Uma linha por etapa numa escala fixa: barra clara (edição anterior), barra
 * escura (edição atual) e um traço vertical na meta.
 */
export function BulletRows({ rows, max, previousLabel, currentLabel }: { rows: BulletRow[]; max: number; previousLabel: string; currentLabel: string }) {
  const percent = (value: number) => `${Math.min((value / max) * 100, 100)}%`;
  return (
    <div>
      <ul className="flex flex-col gap-5">
        {rows.map((row) => (
          <li key={row.label} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm">
            <span className="text-ink">{row.label}</span>
            <span className="relative flex flex-col gap-0.5">
              {row.previous !== undefined ? (
                <span className="h-2.5 rounded-r-[4px]" style={{ width: percent(row.previous), background: "var(--color-series-1-light)" }} />
              ) : null}
              <span className="h-2.5 rounded-r-[4px]" style={{ width: percent(row.current), background: "var(--color-series-1)" }} />
              {row.target !== undefined ? (
                <span
                  aria-hidden
                  className="absolute -top-1.5 -bottom-1.5 w-0.5 bg-ink"
                  style={{ left: percent(row.target) }}
                />
              ) : null}
            </span>
            <span className="text-right font-semibold text-ink">{row.currentDisplay}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_2.5rem] gap-3 text-xs text-ink-3">
        <span />
        <span className="flex justify-between border-t border-line-strong pt-1">
          <span>0</span>
          <span>{max / 2}</span>
          <span>{max}</span>
        </span>
        <span />
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-sm" style={{ background: "var(--color-series-1-light)" }} />
          {previousLabel}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-sm" style={{ background: "var(--color-series-1)" }} />
          {currentLabel}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-0.5 bg-ink" />
          Meta
        </li>
      </ul>
    </div>
  );
}

/** Linha mínima de tendência, sem eixos. Decorativa: o valor fica ao lado em texto. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return <span className={cn("block h-6 w-16", className)} />;
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * 60 + 2;
    const y = 20 - ((value - min) / range) * 16;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const [lastX, lastY] = points[points.length - 1].split(",");
  return (
    <svg viewBox="0 0 64 24" aria-hidden className={cn("h-6 w-16", className)} fill="none">
      <polyline points={points.join(" ")} stroke="var(--color-series-1)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lastX} cy={lastY} r="2" fill="var(--color-series-1)" />
    </svg>
  );
}
