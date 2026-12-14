// O estado da franquia do assistente, como a função ai_usage_summary devolve.
// Puro e sem preço: pode ir para o navegador.

/** O que a função ai_usage_summary devolve à própria conta. */
export type UsageSummary = {
  percentual: number;
  perguntas: number;
  perguntas_hoje: number;
  limite_diario: number;
  tokens_entrada: number;
  tokens_saida: number;
  renova_em: string;
  liberado: boolean;
  motivo: "limite_mensal" | "limite_diario" | "limite_global" | null;
};

export function toUsageSummary(value: unknown): UsageSummary | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const motivo = row.motivo;
  return {
    percentual: Number(row.percentual) || 0,
    perguntas: Number(row.perguntas) || 0,
    perguntas_hoje: Number(row.perguntas_hoje) || 0,
    limite_diario: Number(row.limite_diario) || 0,
    tokens_entrada: Number(row.tokens_entrada) || 0,
    tokens_saida: Number(row.tokens_saida) || 0,
    renova_em: typeof row.renova_em === "string" ? row.renova_em : "",
    liberado: row.liberado === true,
    motivo: motivo === "limite_mensal" || motivo === "limite_diario" || motivo === "limite_global" ? motivo : null,
  };
}

const DAY = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });

/** "1º de janeiro", "15 de março": o dia em que a franquia volta. */
export function renewalDay(iso: string): string {
  return iso ? DAY.format(new Date(iso)).replace(/^1 de /, "1º de ") : "";
}

/** A frase que explica por que o assistente não respondeu, ou null quando está liberado. */
export function limitMessage(usage: Pick<UsageSummary, "liberado" | "motivo" | "renova_em">): string | null {
  if (usage.liberado) return null;
  const renewal = renewalDay(usage.renova_em);
  if (usage.motivo === "limite_diario") return "Você chegou ao limite de perguntas de hoje. Amanhã o assistente volta a responder.";
  if (usage.motivo === "limite_global") {
    return `O assistente está pausado até ${renewal || "o início do próximo mês"}: o teto de uso do mês foi atingido.`;
  }
  return `A franquia do assistente deste mês acabou.${renewal ? ` Ela renova em ${renewal}.` : ""}`;
}
