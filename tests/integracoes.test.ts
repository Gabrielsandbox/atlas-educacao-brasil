import { describe, expect, it } from "vitest";

import { isDataset, normalize } from "@/lib/integracoes/schema";
import { dataBrief, hasData, headline, type SchoolData } from "@/lib/integracoes/summary";

describe("contrato da API de ingestão", () => {
  it("aceita uma matrícula válida e descarta campos que identificam o aluno", () => {
    const { records, rejected } = normalize("matriculas", [
      { id: 1001, turma_id: "T-3A", ano_letivo: "2026", etapa: "fundamental_1", turno: "manha", situacao: "ativa", nome: "Fulano de Tal", cpf: "000.000.000-00", telefone: "81999990000" },
    ]);
    expect(rejected).toEqual([]);
    expect(records).toEqual([{ id: "1001", turma_id: "T-3A", ano_letivo: 2026, etapa: "fundamental_1", turno: "manha", situacao: "ativa" }]);
  });

  it("rejeita só o registro errado e diz o motivo", () => {
    const { records, rejected } = normalize("matriculas", [
      { id: "A", ano_letivo: 2026, etapa: "fundamental_1", situacao: "ativa" },
      { id: "B", ano_letivo: 2026, etapa: "primario", situacao: "ativa" },
      { ano_letivo: 2026, etapa: "medio", situacao: "ativa" },
      { id: "D", ano_letivo: 2026, etapa: "medio", situacao: "ativa", data_matricula: "10/11/2025" },
    ]);
    expect(records.map((record) => record.id)).toEqual(["A"]);
    expect(rejected.map((item) => [item.indice, item.id])).toEqual([[1, "B"], [2, null], [3, "D"]]);
    expect(rejected[0].motivo).toContain("etapa");
    expect(rejected[2].motivo).toBe("data_matricula: use o formato AAAA-MM-DD");
  });

  it("fica com a última ocorrência quando o id se repete no lote", () => {
    const { records } = normalize("turmas", [
      { id: "T1", ano_letivo: 2026, etapa: "medio", vagas: 30 },
      { id: "T1", ano_letivo: 2026, etapa: "medio", vagas: 35 },
    ]);
    expect(records).toEqual([{ id: "T1", ano_letivo: 2026, etapa: "medio", vagas: 35 }]);
  });

  it("converte a competência da cobrança no primeiro dia do mês", () => {
    const { records, rejected } = normalize("cobrancas", [
      { id: "C1", competencia: "2026-11", valor: "980.50", situacao: "paga" },
      { id: "C2", competencia: "2026-13", valor: 980, situacao: "paga" },
      { id: "C3", competencia: "2026-11", valor: -1, situacao: "paga" },
    ]);
    expect(records).toEqual([{ id: "C1", competencia: "2026-11-01", valor: 980.5, situacao: "paga" }]);
    expect(rejected.map((item) => item.id)).toEqual(["C2", "C3"]);
  });

  it("reconhece só os quatro conjuntos", () => {
    expect(["turmas", "matriculas", "interessados", "cobrancas"].every(isDataset)).toBe(true);
    expect(isDataset("alunos")).toBe(false);
    expect(isDataset("constructor")).toBe(false);
  });
});

const EMPTY: SchoolData = {
  registros: { turmas: 0, matriculas: 0, interessados: 0, cobrancas: 0 },
  atualizado_em: null,
  ano_letivo: null,
  matriculas_por_ano: [],
  matriculas_por_etapa: [],
  turmas: [],
  funil_por_situacao: [],
  funil_por_origem: [],
  funil_por_mes: [],
  financeiro_por_mes: [],
};

const DATA: SchoolData = {
  ...EMPTY,
  registros: { turmas: 2, matriculas: 4, interessados: 3, cobrancas: 2 },
  atualizado_em: "2026-12-14T17:00:00Z",
  ano_letivo: 2026,
  matriculas_por_ano: [{ ano: 2026, ativas: 2, saidas: 2, total: 4 }],
  matriculas_por_etapa: [{ etapa: "fundamental_1", turno: "manha", ativas: 2 }],
  turmas: [
    { nome: "3º B", etapa: "fundamental_1", serie: "3º ano", turno: "tarde", vagas: 30, ativas: 0, ocupacao: 0 },
    { nome: "3º A", etapa: "fundamental_1", serie: "3º ano", turno: "manha", vagas: 30, ativas: 2, ocupacao: 6.7 },
  ],
  funil_por_situacao: [{ situacao: "matriculado", total: 1 }, { situacao: "perdido", total: 1 }, { situacao: "visitou", total: 1 }],
  funil_por_origem: [{ origem: "Google", total: 2, visitaram: 1, matriculados: 0 }],
  funil_por_mes: [{ mes: "2026-11", novos: 2, matriculados: 0 }],
  financeiro_por_mes: [{ competencia: "2026-11", faturado: 1880, recebido: 900, em_atraso: 980, descontos: 80, cobrancas_em_atraso: 1 }],
};

describe("resumo dos dados da instituição", () => {
  it("sabe quando não há nada", () => {
    expect(hasData(EMPTY)).toBe(false);
    expect(dataBrief(EMPTY)).toContain("ainda não ligou nenhum sistema");
  });

  it("calcula os números de cabeçalho", () => {
    const top = headline(DATA);
    expect(top.active).toBe(2);
    expect(top.occupancy).toBeCloseTo((2 / 60) * 100);
    expect(top.conversion).toBeCloseTo(100 / 3);
    expect(top.overdueShare).toBeCloseTo((980 / 1880) * 100);
  });

  it("escreve o resumo que o analista lê, sem dado individual", () => {
    const brief = dataBrief(DATA);
    expect(brief).toContain("Ano letivo 2026: 2 matrículas ativas, 2 saídas");
    expect(brief).toContain("- 3º B (Fundamental 1, 3º ano, tarde): 30 vagas, 0 ativas, 0%");
    expect(brief).toContain("Google 2 interessados, 1 visitaram, 0 matricularam");
    expect(brief).toContain("- 2026-11: faturado 1.880, recebido 900, em atraso 980 (1 cobranças), descontos 80");
  });
});
