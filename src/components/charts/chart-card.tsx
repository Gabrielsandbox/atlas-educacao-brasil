"use client";

import { useId, useState } from "react";

import { cn } from "@/lib/cn";

export type LegendItem = { label: string; color: string };
export type ChartTable = { columns: string[]; rows: string[][] };

type Props = {
  title: string;
  description?: string;
  legend?: LegendItem[];
  /** Os mesmos dados do gráfico, para quem prefere ler ou usa leitor de tela. */
  table: ChartTable;
  footnote?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/** Moldura de gráfico: título, legenda, alternância gráfico/tabela e nota de fonte. */
export function ChartCard({ title, description, legend, table, footnote, className, children }: Props) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={cn("rounded-card border border-line bg-surface", className)}>
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 id={headingId} className="font-semibold text-ink">
            {title}
          </h2>
          {description ? <p className="mt-0.5 text-sm text-ink-2">{description}</p> : null}
        </div>
        <div role="group" aria-label="Como ver os dados" className="flex rounded-control bg-sunken p-0.5 text-sm">
          {(["chart", "table"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={cn(
                "h-7 rounded-md px-3 font-medium transition-colors",
                view === option ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink",
              )}
            >
              {option === "chart" ? "Gráfico" : "Tabela"}
            </button>
          ))}
        </div>
      </header>

      {legend && view === "chart" ? (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 px-5 pt-3 text-sm text-ink-2">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-2">
              <span aria-hidden className="size-2.5 rounded-sm" style={{ background: item.color }} />
              {item.label}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="px-5 pt-4 pb-5">
        {view === "chart" ? (
          children
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink-2">
                  {table.columns.map((column, index) => (
                    <th key={column} scope="col" className={cn("py-2 font-medium", index > 0 && "pl-4 text-right")}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row[0]} className="border-b border-line last:border-0">
                    {row.map((cell, index) =>
                      index === 0 ? (
                        <th key={index} scope="row" className="py-2 text-left font-medium text-ink">
                          {cell}
                        </th>
                      ) : (
                        <td key={index} className="py-2 pl-4 text-right text-ink">
                          {cell}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {footnote ? <p className="border-t border-line px-5 py-3 text-sm text-ink-3">{footnote}</p> : null}
    </section>
  );
}
