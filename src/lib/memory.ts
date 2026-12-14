export type UserMemory = {
  facts: string[];
  priorities: string[];
  openQuestions: string[];
  turns: number;
};

export const emptyMemory: UserMemory = {
  facts: [],
  priorities: [],
  openQuestions: [],
  turns: 0,
};

function lines(value: unknown, max: number) {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const text = String(item ?? "").replace(/\s+/g, " ").trim().slice(0, 180);
    const key = text.toLowerCase();
    if (text.length < 4 || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= max) break;
  }
  return out;
}

export function normalizeMemory(input: unknown, turns: number): UserMemory {
  const row = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  return {
    facts: lines(row.facts, 8),
    priorities: lines(row.priorities, 4),
    openQuestions: lines(row.openQuestions, 3),
    turns,
  };
}

export function parseMemoryJson(text: string, turns: number) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return normalizeMemory(JSON.parse(text.slice(start, end + 1)), turns);
  } catch {
    return null;
  }
}

export function memoryBrief(memory: UserMemory) {
  if (memory.turns === 0) return "Ainda não há memória. Esta é a primeira conversa.";
  const block = (title: string, items: string[]) =>
    items.length ? `${title}\n${items.map((item) => `- ${item}`).join("\n")}` : "";
  return [
    `${memory.turns} ${memory.turns === 1 ? "mensagem" : "mensagens"} já entraram neste dossiê.`,
    block("Fatos que ele afirmou sobre a própria escola", memory.facts),
    block("O que ele volta a decidir", memory.priorities),
    block("Decisão ainda aberta", memory.openQuestions),
  ]
    .filter(Boolean)
    .join("\n");
}
