// A resposta do analista termina com duas linhas fixas, "Fontes:" e "Seguir:".
// Aqui elas saem do texto e viram listas.

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  sources: string[];
  follow: string[];
};

export function splitReply(text: string): Omit<ChatMessage, "role"> {
  const sources = text.match(/^Fontes:\s*(.+)$/m)?.[1].split(",").map((item) => item.trim()).filter(Boolean) ?? [];
  const follow = text.match(/^Seguir:\s*(.+)$/m)?.[1].split("|").map((item) => item.trim()).filter(Boolean) ?? [];
  const content = text
    .replace(/^Fontes:.*$/m, "")
    .replace(/^Seguir:.*$/m, "")
    .replace(/\n---\s*$/m, "")
    .trim();
  return { content, sources, follow };
}

/** Garante o formato de uma mensagem lida do banco, onde `messages` é jsonb. */
export function toMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const row = (item ?? {}) as Record<string, unknown>;
      const list = (input: unknown) => (Array.isArray(input) ? input.map(String) : []);
      return {
        role: row.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: String(row.content ?? ""),
        sources: list(row.sources),
        follow: list(row.follow),
      };
    })
    .filter((message) => message.content.length > 0);
}
