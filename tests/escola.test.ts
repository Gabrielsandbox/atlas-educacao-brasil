import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { emptyProfile, type Profile } from "@/lib/escola/account";
import { suggestActions } from "@/lib/escola/acoes";
import { financiamento, ideb, overview, profissional, seriesBasica, seriesSuperior, ufBasica } from "@/lib/escola/atlas-data";
import { suggestTools } from "@/lib/escola/ferramentas";
import { placeReading, spineLine } from "@/lib/escola/lugar";
import { marketingPlan } from "@/lib/escola/marketing";
import { emptyMemory, parseMemoryJson } from "@/lib/escola/memory";
import { institutionBrief, parseProfile } from "@/lib/escola/profile";
import { splitReply, toMessages } from "@/lib/escola/reply";
import { findMunicipio, ufTotals } from "@/lib/escola/territorio";

const school: Profile = {
  ...emptyProfile,
  segment: "escola",
  institutionName: "Colégio Exemplo",
  teachingLevel: "fundamental",
  roleTitle: "direcao",
  city: "caruaru",
  state: "PE",
  dependence: "privada",
  courses: "fundamental 1 e 2",
  shifts: "manha,tarde",
  enrollment: "420",
  occupancy: "68%",
};

describe("base nacional da leitura", () => {
  // atlas-data.ts alimenta as regras e o analista; o banco é carregado de atlas.json.
  // Este teste impede que as duas cópias dos números se afastem.
  const curated = JSON.parse(readFileSync("data/curated/atlas.json", "utf8")) as {
    observations: { indicator: string; territory: string; year: number; values: Record<string, number> }[];
  };
  const value = (indicator: string, year: number, dimension: string, territory = "BR") =>
    curated.observations.find((row) => row.indicator === indicator && row.year === year && row.territory === territory && dimension in row.values)
      ?.values[dimension];

  it("bate com data/curated/atlas.json", () => {
    for (const row of seriesBasica) {
      expect(value("matriculas_basica", Number(row.ano), "total")).toBe(row.total);
      expect(value("matriculas_basica", Number(row.ano), "publica")).toBe(row.publica);
      expect(value("matriculas_basica", Number(row.ano), "privada")).toBe(row.privada);
    }
    for (const row of seriesSuperior) {
      expect(value("matriculas_superior", Number(row.ano), "total")).toBe(row.total);
      expect(value("matriculas_superior", Number(row.ano), "ead")).toBe(row.ead);
      expect(value("matriculas_superior", Number(row.ano), "presencial")).toBe(row.presencial);
    }
    const stage = { "Anos iniciais": "anos_iniciais", "Anos finais": "anos_finais", "Ensino médio": "ensino_medio" } as Record<string, string>;
    for (const row of ideb) {
      expect(value("ideb", 2023, stage[row.etapa])).toBe(row.y2023);
      expect(value("ideb", 2025, stage[row.etapa])).toBe(row.y2025);
      expect(value("ideb_meta", 2025, stage[row.etapa])).toBe(row.meta);
    }
    for (const row of ufBasica) {
      expect(value("matriculas_basica", 2025, "total", row.uf)).toBe(row.matriculas);
      expect(value("ideb", 2025, "anos_iniciais", row.uf)).toBe(row.ideb);
    }
    expect(value("matriculas_profissional", 2025, "total")).toBe(profissional.total);
    expect(value("matriculas_profissional", 2021, "total")).toBe(profissional.base2021);
    expect(value("profissional_rede_pct", 2025, "estadual")).toBe(profissional.estadual);
    expect(value("fundeb_receita", 2025, "total")).toBe(financiamento.receita);
    expect(value("fundeb_receita", 2025, "uniao")).toBe(financiamento.uniao);
    expect(value("fundeb_valor_aluno_min", 2025, "vaaf")).toBe(financiamento.vaaf);
    expect(value("prouni_matriculas", 2025, "total")).toBe(financiamento.prouni);
    expect(value("escolas_basica", 2025, "total")).toBe(overview.escolas);
    expect(value("ies_superior", 2025, "total")).toBe(overview.ies);
  });
});

describe("território", () => {
  it("acha o município sem depender de acento ou caixa", () => {
    expect(findMunicipio("caruaru", "pe")?.nome).toBe("Caruaru");
    expect(findMunicipio("Sao Paulo", "SP")?.nome).toBe("São Paulo");
    expect(findMunicipio("Caruaru", "SP")).toBeNull();
    expect(findMunicipio("x", "PE")).toBeNull();
  });

  it("soma os municípios por estado e fecha com o total nacional do censo de 2025", () => {
    const totals = ufTotals();
    expect(totals).toHaveLength(27);
    expect(totals.reduce((sum, state) => sum + state.mat, 0)).toBe(46_018_380);
  });
});

describe("leitura da escola", () => {
  const municipio = findMunicipio(school.city, school.state);
  const place = placeReading(school);

  it("lê cidade e estado da ficha", () => {
    expect(place.cityLabel).toBe("Caruaru");
    expect(place.stateName).toBe("Pernambuco");
    expect(place.cityBands.map((band) => band.id)).toEqual(["inf", "fund", "med"]);
    expect(spineLine(place)).toMatch(/^Caruaru: /);
  });

  it("cai para o estado quando a cidade não existe", () => {
    const lost = placeReading({ ...school, city: "Cidade Que Não Existe" });
    expect(lost.municipio).toBeNull();
    expect(lost.cityBands).toEqual([]);
    expect(spineLine(lost)).toBe("Pernambuco: a cidade da ficha não bateu, a leitura fica no estado.");
  });

  it("põe encher a turma em primeiro quando a ocupação é baixa", () => {
    const actions = suggestActions(school, municipio, emptyMemory);
    expect(actions[0].id).toBe("reter");
    expect(actions[0].move).toContain("68%");
    expect(actions.length).toBeLessThanOrEqual(4);
  });

  it("o que a pessoa contou ao assistente pesa na ordem das ações", () => {
    const base = suggestActions(school, municipio, emptyMemory).find((action) => action.id === "integral");
    const heard = suggestActions(school, municipio, { ...emptyMemory, priorities: ["Abrir tempo integral"], turns: 1 }).find(
      (action) => action.id === "integral",
    );
    expect(heard!.weight).toBe(base!.weight + 24);
  });

  it("zera a verba de anúncio com a escola cheia e não indica Google Ads", () => {
    const full = { ...school, occupancy: "95%" };
    const plan = marketingPlan(full, municipio, emptyMemory);
    expect(plan.spend).toBe("Verba de aquisição: zero.");
    expect(suggestTools(full, plan, emptyMemory).map((tool) => tool.id)).not.toContain("ads");
  });

  it("indica planilha para escola pequena e funil para rede", () => {
    const plan = marketingPlan(school, municipio, emptyMemory);
    expect(suggestTools(school, plan, emptyMemory).map((tool) => tool.id)).toContain("planilha");
    const network = { ...school, segment: "rede" };
    expect(suggestTools(network, marketingPlan(network, municipio, emptyMemory), emptyMemory).map((tool) => tool.id)).toContain("rd");
  });
});

describe("ficha", () => {
  it("aceita a ficha mínima e limpa os campos", () => {
    const result = parseProfile({ segment: "escola", institutionName: "  Colégio Exemplo ", teachingLevel: "medio", roleTitle: "direcao", state: "pe", enrollment: "1.200 alunos", shifts: "manha,noite,inventado" });
    expect(result.profile).toMatchObject({ institutionName: "Colégio Exemplo", state: "PE", enrollment: "1200", shifts: "manha,noite" });
  });

  it("aponta o campo que falta", () => {
    expect(parseProfile({ segment: "escola", institutionName: "C", roleTitle: "" }).errors).toEqual({
      institutionName: "Informe o nome da instituição.",
      teachingLevel: "Informe a etapa de ensino.",
      roleTitle: "Informe o seu papel.",
    });
  });

  it("não exige etapa de quem não é instituição de ensino", () => {
    const result = parseProfile({ segment: "pesquisa", institutionName: "Instituto", roleTitle: "pesquisa", teachingLevel: "medio" });
    expect(result.profile?.teachingLevel).toBe("");
  });

  it("resume a ficha sem os campos vazios", () => {
    expect(institutionBrief({ ...emptyProfile, institutionName: "Colégio Exemplo", state: "" })).toBe("Segmento: escola\nNome: Colégio Exemplo");
  });
});

describe("resposta do analista", () => {
  it("separa o texto das linhas de fontes e de próximas perguntas", () => {
    const reply = splitReply("Encha a turma.\n\nO censo caiu.\nFontes: INEP Censo Escolar, IBGE\nSeguir: E a mensalidade? | Vale abrir o integral?");
    expect(reply).toEqual({
      content: "Encha a turma.\n\nO censo caiu.",
      sources: ["INEP Censo Escolar", "IBGE"],
      follow: ["E a mensalidade?", "Vale abrir o integral?"],
    });
  });

  it("aceita resposta sem as duas linhas finais", () => {
    expect(splitReply("Só o texto.")).toEqual({ content: "Só o texto.", sources: [], follow: [] });
  });

  it("lê mensagens do banco com tolerância", () => {
    expect(toMessages([{ role: "assistant", content: "oi", sources: ["INEP"] }, { role: "x", content: "" }, null])).toEqual([
      { role: "assistant", content: "oi", sources: ["INEP"], follow: [] },
    ]);
    expect(toMessages("lixo")).toEqual([]);
  });

  it("extrai a memória de uma resposta com texto em volta", () => {
    expect(parseMemoryJson('Claro: {"facts":["420 alunos","420 alunos"],"priorities":[],"openQuestions":["Se abre o integral"]} pronto', 3)).toEqual({
      facts: ["420 alunos"],
      priorities: [],
      openQuestions: ["Se abre o integral"],
      turns: 3,
    });
    expect(parseMemoryJson("sem json", 1)).toBeNull();
  });
});
