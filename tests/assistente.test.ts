import { describe, expect, it } from "vitest";

import { addSpend, costOf, isPriced, noSpend, priceOf } from "@/lib/assistente/pricing";
import { TOOLS, TOOL_LABEL, runTool, type ToolContext } from "@/lib/assistente/tools";
import { limitMessage, toUsageSummary } from "@/lib/assistente/usage";
import { emptyMemory } from "@/lib/escola/memory";
import { visibleText } from "@/lib/escola/reply";

describe("custo de uma chamada", () => {
  it("soma entrada, saída, leitura e escrita de cache pelo preço do modelo", () => {
    const usage = { input_tokens: 1_000, output_tokens: 500, cache_read_input_tokens: 8_000, cache_creation_input_tokens: 2_000 };
    // Opus 5.5: 1000×4 + 500×20 + 8000×0,20 + 2000×5 = 25.600 por milhão.
    expect(costOf("claude-opus-5-5", usage)).toBeCloseTo(0.0256, 6);
    expect(costOf("claude-haiku-5-5", usage)).toBeCloseTo(0.00068, 6);
  });

  it("cobra modelo desconhecido pelo mais caro, para o limite errar para mais", () => {
    expect(isPriced("claude-de-amanha")).toBe(false);
    expect(priceOf("claude-de-amanha")).toEqual(priceOf("claude-fable-5-2"));
    expect(costOf("claude-de-amanha", { output_tokens: 1_000_000 })).toBe(40);
  });

  it("ignora contador ausente, nulo ou negativo", () => {
    expect(costOf("claude-opus-5-5", {})).toBe(0);
    expect(costOf("claude-opus-5-5", { input_tokens: null, output_tokens: -50 })).toBe(0);
  });

  it("acumula as rodadas de uma pergunta", () => {
    const first = addSpend(noSpend, "claude-opus-5-5", { input_tokens: 100, output_tokens: 40, cache_creation_input_tokens: 6_000 });
    const total = addSpend(first, "claude-opus-5-5", { input_tokens: 300, output_tokens: 600, cache_read_input_tokens: 6_000 });
    expect(total).toMatchObject({ requests: 2, input: 400, output: 640, cacheRead: 6_000, cacheWrite: 6_000 });
    expect(total.cost).toBeCloseTo((400 * 4 + 640 * 20 + 6_000 * 0.2 + 6_000 * 5) / 1_000_000, 8);
    expect(noSpend.requests).toBe(0);
  });
});

describe("franquia", () => {
  const base = {
    percentual: 42.5,
    perguntas: 31,
    perguntas_hoje: 4,
    limite_diario: 80,
    tokens_entrada: 410_000,
    tokens_saida: 38_000,
    renova_em: "2027-01-01T03:00:00+00:00",
    liberado: true,
    motivo: null,
  };

  it("lê o que o banco devolve e descarta o que não entende", () => {
    expect(toUsageSummary(base)).toEqual(base);
    expect(toUsageSummary(null)).toBeNull();
    expect(toUsageSummary({ liberado: "sim", motivo: "outro" })).toMatchObject({ liberado: false, motivo: null, percentual: 0 });
  });

  it("não diz nada enquanto está liberado", () => {
    expect(limitMessage(base)).toBeNull();
  });

  it("explica cada limite e quando ele volta", () => {
    expect(limitMessage({ ...base, liberado: false, motivo: "limite_mensal" })).toBe(
      "A franquia do assistente deste mês acabou. Ela renova em 1º de janeiro.",
    );
    expect(limitMessage({ ...base, liberado: false, motivo: "limite_diario" })).toMatch(/limite de perguntas de hoje/);
    expect(limitMessage({ ...base, liberado: false, motivo: "limite_global" })).toMatch(/pausado até 1º de janeiro/);
  });
});

describe("texto durante a resposta", () => {
  it("esconde as linhas de Fontes e Seguir, inteiras ou pela metade", () => {
    expect(visibleText("A matrícula caiu 2,3%.\n\nFontes: INEP\nSeguir: a | b")).toBe("A matrícula caiu 2,3%.");
    expect(visibleText("A matrícula caiu 2,3%.\n\nFon")).toBe("A matrícula caiu 2,3%.");
    expect(visibleText("A matrícula caiu 2,3%.\n\nSeguir")).toBe("A matrícula caiu 2,3%.");
  });

  it("não corta palavra comum que só começa parecido no meio da frase", () => {
    expect(visibleText("Fontes oficiais mostram queda.\nSegue o número")).toBe("Fontes oficiais mostram queda.\nSegue o número");
  });
});

describe("consultas do analista", () => {
  const context = (): ToolContext => ({ supabase: null as never, memory: { ...emptyMemory, turns: 3 }, dirty: false });

  it("toda consulta tem rótulo para a tela e esquema com os campos obrigatórios", () => {
    for (const tool of TOOLS) {
      expect(TOOL_LABEL[tool.name], tool.name).toBeTruthy();
      expect(tool.input_schema.type).toBe("object");
      expect(Array.isArray(tool.input_schema.required), tool.name).toBe(true);
    }
  });

  it("recusa consulta que não existe e entrada fora do esquema", async () => {
    expect(await runTool("apagar_tudo", {}, context())).toMatchObject({ isError: true });
    expect(await runTool("constructor", {}, context())).toMatchObject({ isError: true });
    const bad = await runTool("consultar_dados_escola", { conjunto: "alunos" }, context());
    expect(bad.isError).toBe(true);
    expect(bad.content).toContain("INVALID_JSON");
    expect((await runTool("consultar_dados_escola", { conjunto: "turmas", agrupar_por: ["a", "b", "c", "d"] }, context())).isError).toBe(true);
  });

  it("guarda a memória no formato do dossiê, com os tetos de cada lista", async () => {
    const ctx = context();
    const result = await runTool(
      "guardar_memoria",
      {
        fatos: ["420 alunos no fundamental", "420 alunos no fundamental", "Mensalidade de R$ 980", ...Array.from({ length: 10 }, (_, n) => `Fato número ${n}`)],
        prioridades: ["Abrir tempo integral"],
        decisoes_abertas: ["Se abre o integral"],
      },
      ctx,
    );
    expect(result.isError).toBeUndefined();
    expect(ctx.dirty).toBe(true);
    expect(ctx.memory.facts).toHaveLength(8);
    expect(ctx.memory.facts.slice(0, 2)).toEqual(["420 alunos no fundamental", "Mensalidade de R$ 980"]);
    expect(ctx.memory.priorities).toEqual(["Abrir tempo integral"]);
    expect(ctx.memory.openQuestions).toEqual(["Se abre o integral"]);
    expect(ctx.memory.turns).toBe(3);
  });

  it("acha um município pelo nome e pela UF, sem acento", async () => {
    const result = await runTool("consultar_municipio", { cidade: "sao paulo", uf: "sp" }, context());
    const row = JSON.parse(result.content);
    expect(row).toMatchObject({ municipio: "São Paulo", uf: "SP" });
    expect(row.matriculas_basica_2024.total).toBeGreaterThan(1_000_000);
    expect(row.fontes).toContain("Censo Escolar 2024");
  });

  it("pede a UF quando o nome existe em mais de um estado, e não inventa cidade", async () => {
    const many = JSON.parse((await runTool("consultar_municipio", { cidade: "Bom Jesus" }, context())).content);
    expect(many.opcoes.length).toBeGreaterThan(1);
    const none = JSON.parse((await runTool("consultar_municipio", { cidade: "Cidade Que Não Existe" }, context())).content);
    expect(none).toMatchObject({ encontrados: 0 });
  });
});
