// Funções puras sobre as observações de mercado. As páginas montam indicadores
// e gráficos a partir daqui, sem números escritos no código.

export type ObservationStatus = "oficial" | "aproximado" | "estimativa" | "reconstrucao";

export type Observation = {
  indicator: string;
  territory: string;
  year: number;
  dimension: string;
  value: number;
  status: ObservationStatus;
  note: string | null;
};

export type SeriesPoint = { year: number } & Record<string, number | undefined>;

type Filter = { indicator: string; territory?: string; dimension?: string; year?: number };

function matches(row: Observation, { indicator, territory = "BR", dimension, year }: Filter): boolean {
  return (
    row.indicator === indicator &&
    row.territory === territory &&
    (dimension === undefined || row.dimension === dimension) &&
    (year === undefined || row.year === year)
  );
}

/** Uma observação exata, ou undefined quando o dado não existe. */
export function find(rows: Observation[], filter: Filter): Observation | undefined {
  return rows.find((row) => matches(row, { dimension: "total", ...filter }));
}

export function valueOf(rows: Observation[], filter: Filter): number | undefined {
  return find(rows, filter)?.value;
}

/** Anos com dado para o indicador, em ordem crescente. */
export function yearsOf(rows: Observation[], indicator: string, territory = "BR"): number[] {
  const years = rows.filter((row) => matches(row, { indicator, territory })).map((row) => row.year);
  return [...new Set(years)].sort((a, b) => a - b);
}

/** Último ano com dado na dimensão pedida. */
export function latestYear(rows: Observation[], indicator: string, dimension = "total"): number | undefined {
  const years = rows.filter((row) => matches(row, { indicator, dimension })).map((row) => row.year);
  return years.length ? Math.max(...years) : undefined;
}

/** Série temporal com uma coluna por dimensão: [{ year, total, publica, ... }]. */
export function seriesOf(rows: Observation[], indicator: string, dimensions: string[], territory = "BR"): SeriesPoint[] {
  return yearsOf(rows, indicator, territory)
    .map((year) => {
      const point: SeriesPoint = { year };
      for (const dimension of dimensions) {
        point[dimension] = valueOf(rows, { indicator, territory, dimension, year });
      }
      return point;
    })
    .filter((point) => dimensions.some((dimension) => point[dimension] !== undefined));
}

/** Observação do ano imediatamente anterior na série (não necessariamente ano − 1). */
export function previous(rows: Observation[], filter: Filter & { year: number }): Observation | undefined {
  const dimension = filter.dimension ?? "total";
  const earlier = rows
    .filter((row) => matches(row, { ...filter, dimension, year: undefined }) && row.year < filter.year)
    .sort((a, b) => b.year - a.year);
  return earlier[0];
}

/** Variação percentual entre dois valores, ou undefined se não há base. */
export function percentChange(current: number | undefined, base: number | undefined): number | undefined {
  if (current === undefined || base === undefined || base === 0) return undefined;
  return ((current - base) / base) * 100;
}

export function share(part: number | undefined, whole: number | undefined): number | undefined {
  if (part === undefined || whole === undefined || whole === 0) return undefined;
  return (part / whole) * 100;
}

/** Valor por território (exceto BR) para um indicador, ano e dimensão. */
export function byTerritory(rows: Observation[], indicator: string, year: number, dimension = "total"): Map<string, number> {
  const result = new Map<string, number>();
  for (const row of rows) {
    if (row.indicator === indicator && row.year === year && row.dimension === dimension && row.territory !== "BR") {
      result.set(row.territory, row.value);
    }
  }
  return result;
}

export const STATUS_LABEL: Record<ObservationStatus, string> = {
  oficial: "Oficial",
  aproximado: "Aproximado",
  estimativa: "Estimativa",
  reconstrucao: "Reconstrução",
};
