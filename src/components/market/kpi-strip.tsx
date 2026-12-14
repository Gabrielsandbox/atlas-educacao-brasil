import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

export type Kpi = {
  label: string;
  value: string;
  /** Variação já formatada ("+1,5%") e o sinal, para escolher o ícone. */
  delta?: { text: string; sign: number };
  detail?: string;
};

/**
 * Faixa de indicadores. A variação usa tinta neutra: matrícula subir ou cair
 * não é, por si só, boa ou má notícia.
 */
export function KpiStrip({ items }: { items: Kpi[] }) {
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-card border border-line bg-line gap-px lg:grid-cols-4">
      {items.map((item) => {
        const Icon = !item.delta ? null : item.delta.sign > 0 ? ArrowUpRight : item.delta.sign < 0 ? ArrowDownRight : Minus;
        return (
          <div key={item.label} className="flex flex-col bg-surface px-5 py-4">
            <dt className="text-sm text-ink-2">{item.label}</dt>
            <dd className="mt-1 text-[1.75rem] leading-tight font-semibold tracking-tight text-ink">{item.value}</dd>
            <dd className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-ink-3">
              {item.delta && Icon ? (
                <span className="inline-flex items-center gap-0.5 font-medium text-ink-2">
                  <Icon aria-hidden className="size-4" />
                  {item.delta.text}
                </span>
              ) : null}
              {item.detail ? <span>{item.detail}</span> : null}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function KpiStripSkeleton() {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-card border border-line bg-line gap-px lg:grid-cols-4">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="bg-surface px-5 py-4">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton mt-2 h-8 w-28" />
          <div className="skeleton mt-2 h-4 w-32" />
        </div>
      ))}
    </div>
  );
}
