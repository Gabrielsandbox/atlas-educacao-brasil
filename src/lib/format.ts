// Formatação de números e datas no padrão brasileiro.

const TIME_ZONE = "America/Sao_Paulo";

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** 46018380 → "46,0 mi". */
export function formatMillions(value: number, digits = 1): string {
  return `${formatNumber(value / 1_000_000, digits)} mi`;
}

/** 325500000000 → "R$ 325,5 bi". */
export function formatBillionsBrl(value: number, digits = 1): string {
  return `R$ ${formatNumber(value / 1_000_000_000, digits)} bi`;
}

export function formatBrl(value: number): string {
  return `R$ ${formatNumber(Math.round(value))}`;
}

export function formatPercent(value: number, digits = 1): string {
  return `${formatNumber(value, digits)}%`;
}

/** Variação com sinal explícito: "+1,5%", "−2,3%". */
export function formatDelta(value: number, digits = 1, suffix = "%"): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatNumber(Math.abs(value), digits)}${suffix}`;
}

/** Contagem compacta: milhões com uma casa, milhares inteiros. */
export function formatCount(value: number): string {
  if (Math.abs(value) >= 1_000_000) return formatMillions(value, 2);
  if (Math.abs(value) >= 10_000) return `${formatNumber(value / 1_000)} mil`;
  return formatNumber(value);
}

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: TIME_ZONE }).replace(".", "");
}

/** "há 5 min", "há 3 h", "ontem" ou a data. `now` entra por parâmetro para o teste. */
export function formatRelative(iso: string, now: Date): string {
  const minutes = Math.round((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  if (hours < 48) return "ontem";
  return formatDay(iso);
}
