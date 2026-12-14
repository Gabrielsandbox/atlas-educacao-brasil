import "server-only";

import Anthropic from "@anthropic-ai/sdk";

// O assistente fala com o Claude pela API da Anthropic. A chave fica só no
// servidor (ANTHROPIC_API_KEY); ANTHROPIC_BASE_URL aponta para um proxy ou
// para um servidor de teste, e o SDK lê as duas variáveis sozinho.

export const CLAUDE_MODEL = process.env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5";

const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;
type Effort = (typeof EFFORTS)[number];
const effort = process.env.ANTHROPIC_EFFORT?.trim() as Effort | undefined;

/** Quanto o modelo se aprofunda antes de responder. É a principal alavanca de custo dentro do mesmo modelo. */
export const CLAUDE_EFFORT: Effort = effort && EFFORTS.includes(effort) ? effort : "medium";

// Modelos em que a API refaz, em outro modelo, um pedido que o filtro de
// segurança recusou. No Haiku esse recurso não existe.
const WITH_FALLBACK = ["claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5", "claude-fable-5-2", "claude-fable-5-1"];

export const FALLBACK: { betas?: Anthropic.Beta.AnthropicBeta[]; fallbacks?: "default" } = WITH_FALLBACK.includes(CLAUDE_MODEL)
  ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }
  : {};

/** O segredo que as funções ai_usage_* exigem, ou undefined se o ambiente não tem o controle de gasto ligado. */
export function usageSecret(): string | undefined {
  return process.env.AI_USAGE_SECRET?.trim() || undefined;
}

/** Cliente da API, ou null quando o ambiente não tem a chave da Anthropic. */
export function claude(): Anthropic | null {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) return null;
  // A chave vai explícita: sem isso o SDK também aceitaria um login local da
  // máquina (ant auth login), e o app passaria a gastar em outra conta.
  // maxRetries fica no padrão (2): o SDK já refaz 429 e 5xx com espera.
  return new Anthropic({ apiKey, timeout: 90_000 });
}
