// Preço dos modelos e a conta do custo de uma pergunta. Puro: sem rede e sem
// banco, para ser testado direto.
//
// Valores em dólar por milhão de tokens, da tabela pública da Anthropic em
// dezembro de 2026. A fatura que vale é a do console da Anthropic; esta conta
// serve para o limite por conta e para o teto do mês.

export type Price = { input: number; output: number; cacheRead: number; cacheWrite: number };

const PRICES: Record<string, Price> = {
  "claude-fable-5-2": { input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10 },
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  // Até 100 mil tokens de entrada por chamada, que é o caso deste assistente.
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

/** Modelo fora da tabela é cobrado pelo mais caro: o limite erra para mais, nunca para menos. */
const UNKNOWN: Price = PRICES["claude-fable-5-2"];

export function priceOf(model: string): Price {
  return PRICES[model] ?? UNKNOWN;
}

export function isPriced(model: string): boolean {
  return Object.hasOwn(PRICES, model);
}

/** Os contadores que a API devolve em `usage`, com os nomes dela. */
export type ApiUsage = {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

export type Spend = {
  /** Chamadas ao modelo nesta pergunta. */
  requests: number;
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  /** Dólares. */
  cost: number;
};

export const noSpend: Spend = { requests: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: 0 };

const count = (value: number | null | undefined) => (typeof value === "number" && value > 0 ? Math.floor(value) : 0);

/** Custo em dólar de uma chamada. */
export function costOf(model: string, usage: ApiUsage): number {
  const price = priceOf(model);
  return (
    (count(usage.input_tokens) * price.input +
      count(usage.output_tokens) * price.output +
      count(usage.cache_read_input_tokens) * price.cacheRead +
      count(usage.cache_creation_input_tokens) * price.cacheWrite) /
    1_000_000
  );
}

/** Soma uma chamada ao total da pergunta. */
export function addSpend(total: Spend, model: string, usage: ApiUsage): Spend {
  return {
    requests: total.requests + 1,
    input: total.input + count(usage.input_tokens),
    output: total.output + count(usage.output_tokens),
    cacheRead: total.cacheRead + count(usage.cache_read_input_tokens),
    cacheWrite: total.cacheWrite + count(usage.cache_creation_input_tokens),
    cost: total.cost + costOf(model, usage),
  };
}
