import "server-only";

// Cliente mínimo da API da xAI, o mesmo provedor e modelo do protótipo.

// XAI_BASE_URL permite apontar para um proxy ou para um servidor de teste.
const ENDPOINT = `${process.env.XAI_BASE_URL?.trim().replace(/\/$/, "") || "https://api.x.ai/v1"}/chat/completions`;
export const XAI_MODEL = process.env.XAI_MODEL?.trim() || "grok-4.20-non-reasoning";

export type Turn = { role: "system" | "user" | "assistant"; content: string };

/** Chave da xAI, ou undefined quando o ambiente não tem o analista configurado. */
export function xaiKey(): string | undefined {
  return process.env.XAI_API_KEY?.trim() || undefined;
}

type Options = { temperature: number; maxTokens: number; timeoutMs: number };

/** Texto da resposta do modelo, ou null se a API falhou ou veio vazia. */
export async function complete(key: string, messages: Turn[], options: Options): Promise<string | null> {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    signal: AbortSignal.timeout(options.timeoutMs),
    body: JSON.stringify({
      model: XAI_MODEL,
      temperature: options.temperature,
      max_tokens: options.maxTokens,
      messages,
    }),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return payload.choices?.[0]?.message?.content?.trim() || null;
}
