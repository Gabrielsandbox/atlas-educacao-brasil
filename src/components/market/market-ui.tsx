import Link from "next/link";

import { cn } from "@/lib/cn";

import { KpiStripSkeleton } from "./kpi-strip";

/** Cabeçalho de página: nome do recorte e, abaixo, a manchete escrita a partir dos dados. */
export function PageHeader({ title, headline, children }: { title: string; headline?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-full">
        <h1 className="text-sm font-semibold text-brand-strong">{title}</h1>
        {headline ? (
          <p className="mt-1 max-w-3xl font-serif text-[2rem] leading-[1.15] font-medium text-ink text-balance">{headline}</p>
        ) : null}
      </div>
      {children}
    </header>
  );
}

/** Seletor de ano por link: o ano escolhido vai na URL (?ano=). */
export function YearPicker({ years, selected, basePath }: { years: number[]; selected: number; basePath: string }) {
  const latest = years[years.length - 1];
  return (
    <nav aria-label="Ano" className="scroll-strip flex max-w-full rounded-control bg-sunken p-0.5 text-sm">
      {years.map((year) => (
        <Link
          key={year}
          href={year === latest ? basePath : `${basePath}?ano=${year}`}
          aria-current={year === selected ? "true" : undefined}
          scroll={false}
          className={cn(
            "flex h-8 shrink-0 items-center rounded-md px-3 font-medium transition-colors",
            year === selected ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink",
          )}
        >
          {year}
        </Link>
      ))}
    </nav>
  );
}

/** Ano pedido na URL, se existir na série; senão o mais recente. */
export function pickYear(years: number[], requested: string | string[] | undefined): number {
  const parsed = typeof requested === "string" ? Number(requested) : NaN;
  return years.includes(parsed) ? parsed : years[years.length - 1];
}

export function MarketPageSkeleton({ title }: { title: string }) {
  return (
    <div aria-busy="true">
      <header className="mb-6">
        <p className="text-sm font-semibold text-brand-strong">{title}</p>
        <div className="skeleton mt-2 h-9 w-full max-w-xl" />
      </header>
      <KpiStripSkeleton />
      <div className="mt-6 rounded-card border border-line bg-surface p-5">
        <div className="skeleton h-5 w-56" />
        <div className="skeleton mt-6 h-64 w-full" />
      </div>
      <span className="sr-only">Carregando os dados…</span>
    </div>
  );
}

/** Aviso quando o banco ainda não tem os dados de um recorte. */
export function NoData({ what }: { what: string }) {
  return (
    <div className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <p className="font-serif text-xl font-medium text-ink">Ainda não há dados de {what}.</p>
      <p className="mx-auto mt-2 max-w-md text-ink-2">
        Os indicadores entram pelo pipeline de dados. Depois da próxima carga, eles aparecem aqui.
      </p>
    </div>
  );
}

/** Cartão simples com título, para blocos que já rotulam os próprios valores. */
export function Panel({ title, description, footnote, className, children }: {
  title: string;
  description?: string;
  footnote?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-card border border-line bg-surface", className)}>
      <header className="px-5 pt-5">
        <h2 className="font-semibold text-ink">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-ink-2">{description}</p> : null}
      </header>
      <div className="px-5 pt-4 pb-5">{children}</div>
      {footnote ? <p className="border-t border-line px-5 py-3 text-sm text-ink-3">{footnote}</p> : null}
    </section>
  );
}
