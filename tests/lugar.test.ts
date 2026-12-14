import { describe, expect, it } from "vitest";

import index from "@/data/escolas/index.json";
import { chegada, entradaDaFicha, nascimentosDe } from "@/lib/escola/chegada";
import {
  alunos,
  buscarEscolas,
  concorrencia,
  distanciaKm,
  etapasDaFicha,
  etapasLabel,
  manchete,
  redeLabel,
  type Escola,
} from "@/lib/escola/concorrencia";
import { escolaPorCodigo, escolasDaUf, escolasMeta } from "@/lib/escola/escolas";
import { mesPorExtenso, reajuste } from "@/lib/escola/reajuste";
import { findMunicipio, ufTotals } from "@/lib/escola/territorio";

const base: Escola = { id: 1, nome: "Colégio Central", mun: 100, rede: 4, cat: 1, loc: 1, cre: 0, pre: 0, ai: 200, af: 100, med: 0, prof: 0, eja: 0, mat: 300, integral: 0, lat: -8.28, lon: -35.97 };
const escola = (over: Partial<Escola>): Escola => ({ ...base, ...over });
// 0,009 grau de latitude é cerca de 1 km.
const perto = escola({ id: 2, nome: "Escola Vizinha", ai: 400, af: 0, mat: 400, lat: -8.289, lon: -35.97 });
const longe = escola({ id: 3, nome: "Colégio Distante", rede: 3, ai: 900, af: 0, mat: 900, lat: -8.38, lon: -35.97 });
const semPonto = escola({ id: 4, nome: "Escola Sem Endereço", rede: 2, ai: 50, af: 0, mat: 50, lat: null, lon: null });
const soMedio = escola({ id: 5, nome: "Médio Puro", ai: 0, af: 0, med: 500, mat: 500, lat: -8.281, lon: -35.97 });
const outraCidade = escola({ id: 6, nome: "Escola da Cidade ao Lado", mun: 200, ai: 120, af: 0, mat: 120, lat: -8.284, lon: -35.97 });
const todas = [base, perto, longe, semPonto, soMedio, outraCidade];

describe("concorrência", () => {
  it("traduz o nível de ensino da ficha nas etapas do censo", () => {
    expect(etapasDaFicha("fundamental")).toEqual(["fundamental"]);
    expect(etapasDaFicha("varias")).toEqual(["infantil", "fundamental", "medio"]);
    expect(etapasDaFicha("superior")).toEqual([]);
    expect(etapasLabel(["infantil", "fundamental", "medio"])).toBe("infantil, fundamental e médio");
    expect(alunos(base, ["fundamental"])).toBe(300);
    expect(alunos(base, ["medio"])).toBe(0);
  });

  it("mede a distância em linha reta", () => {
    expect(distanciaKm({ lat: -8.28, lon: -35.97 }, { lat: -8.289, lon: -35.97 })).toBeCloseTo(1, 1);
  });

  it("no raio, pega só quem tem a etapa e está dentro dele, de qualquer cidade", () => {
    const leitura = concorrencia({ escolas: todas, municipio: 100, etapas: ["fundamental"], propria: base, raioKm: 2 });
    expect(leitura.escopo).toBe("raio");
    expect(leitura.vizinhas.map((item) => item.escola.id)).toEqual([6, 2]);
    expect(leitura.vizinhas[1].km).toBeCloseTo(1, 1);
    expect(leitura.vizinhas[1].y).toBeLessThan(0);
    expect(leitura.semCoordenada).toBe(1);
    // A escola da ficha entra nos totais e na conta da fatia entre as privadas.
    expect(leitura.privadas).toEqual({ escolas: 3, alunos: 820 });
    expect(leitura.fatia).toBeCloseTo(300 / 820);
    expect(leitura.posicao).toBe(2);
  });

  it("sem escola ligada, lê o município inteiro, da maior para a menor", () => {
    const leitura = concorrencia({ escolas: todas, municipio: 100, etapas: ["fundamental"], raioKm: 2 });
    expect(leitura.escopo).toBe("municipio");
    expect(leitura.vizinhas.map((item) => item.escola.id)).toEqual([3, 2, 1, 4]);
    expect(leitura.propria).toBeNull();
    expect(leitura.fatia).toBeNull();
    expect(leitura.publicas).toEqual({ escolas: 2, alunos: 950 });
  });

  it("escola ligada sem coordenada cai para o município", () => {
    const leitura = concorrencia({ escolas: todas, municipio: 100, etapas: ["fundamental"], propria: semPonto, raioKm: 2 });
    expect(leitura.escopo).toBe("municipio");
    expect(leitura.propria?.alunos).toBe(50);
    expect(leitura.vizinhas.some((item) => item.escola.id === 4)).toBe(false);
  });

  it("escreve a manchete a partir dos números", () => {
    const raio = concorrencia({ escolas: todas, municipio: 100, etapas: ["fundamental"], propria: base, raioKm: 2 });
    expect(manchete(raio, "Caruaru")).toBe("2 escolas oferecem fundamental a até 2 km da sua escola: 2 privadas, com 520 alunos.");
    const vazio = concorrencia({ escolas: [base], municipio: 100, etapas: ["fundamental"], propria: base, raioKm: 1 });
    expect(manchete(vazio, "Caruaru")).toBe("Nenhuma outra escola com fundamental a até 1 km da sua escola.");
  });

  it("acha a escola pelo nome, ignorando palavras que toda escola tem", () => {
    expect(buscarEscolas(todas, 100, "Colégio Distante").map((item) => item.id)).toEqual([3]);
    expect(buscarEscolas(todas, 100, "escola")).toEqual([]);
    expect(buscarEscolas(todas, 100, "vizinha", 8)[0].id).toBe(2);
    expect(redeLabel({ rede: 4, cat: 4 })).toBe("Privada filantrópica");
  });
});

describe("escolas do censo", () => {
  it("o índice fecha com o total nacional e com o recorte municipal", () => {
    expect(escolasMeta.ano).toBe(2025);
    expect(escolasMeta.matriculas).toBe(46_018_380);
    expect(ufTotals().reduce((sum, state) => sum + state.esc, 0)).toBe(escolasMeta.escolas);
    expect(Object.keys(index.ufs)).toHaveLength(27);
  });

  it("as escolas de um município somam a matrícula dele", async () => {
    const caruaru = findMunicipio("Caruaru", "PE");
    const escolas = (await escolasDaUf("PE")).filter((item) => item.mun === Number(caruaru?.id));
    expect(escolas.length).toBe(caruaru?.esc);
    expect(escolas.reduce((sum, item) => sum + item.mat, 0)).toBe(caruaru?.mat);
    expect(escolas.reduce((sum, item) => sum + item.cre + item.pre, 0)).toBe(caruaru?.inf);
    const primeira = escolas[0];
    expect(await escolaPorCodigo(primeira.id, "PE")).toEqual(primeira);
    expect(await escolaPorCodigo("abc", "PE")).toBeNull();
    expect(await escolasDaUf("XX")).toEqual([]);
  });

  it("as coordenadas ficam dentro do país", async () => {
    const escolas = await escolasDaUf("AC");
    const comPonto = escolas.filter((item) => item.lat !== null && item.lon !== null);
    expect(comPonto.length).toBeGreaterThan(0);
    for (const item of comPonto) {
      expect(item.lat).toBeGreaterThan(-34);
      expect(item.lat).toBeLessThan(5.5);
      expect(item.lon).toBeGreaterThan(-74.2);
      expect(item.lon).toBeLessThan(-28.5);
    }
  });
});

describe("quem vai chegar", () => {
  const saoPaulo = "3550308";

  it("lê a série de nascimentos do município", () => {
    const serie = nascimentosDe(saoPaulo);
    expect(serie[0]).toEqual({ ano: 2015, nascidos: 177_490 });
    expect(serie.at(-1)?.ano).toBe(2025);
    expect(nascimentosDe("0000000")).toEqual([]);
  });

  it("liga cada turma de entrada ao ano em que nasceu", () => {
    const dados = chegada(saoPaulo, 2026);
    const primeiroAno = dados?.entradas.find((item) => item.id === "fundamental");
    expect(primeiroAno?.turmas[0]).toEqual({ entrada: 2026, nascimento: 2020, nascidos: 146_096, variacao: null });
    expect(primeiroAno?.turmas.at(-1)?.entrada).toBe(2031);
    expect(primeiroAno?.turmas.at(-1)?.variacao).toBeCloseTo(122_348 / 146_096 - 1);
    // Quem entra no médio em 2030 nasceu em 2015, o primeiro ano da série.
    expect(dados?.entradas.find((item) => item.id === "medio")?.turmas[0].nascimento).toBe(2015);
    expect(chegada("0000000", 2026)).toBeNull();
    expect(entradaDaFicha("infantil")).toBe("infantil");
    expect(entradaDaFicha("varias")).toBe("fundamental");
  });
});

describe("reajuste", () => {
  it("usa a área pesquisada do estado e marca a etapa da ficha", () => {
    const dados = reajuste("sp", "fundamental");
    expect(dados.area).toBe("Região metropolitana de São Paulo");
    expect(dados.nacional).toBe(false);
    expect(dados.itens.filter((item) => item.daFicha).map((item) => item.id)).toEqual(["fundamental"]);
    expect(dados.itens.find((item) => item.id === "fundamental")?.brasil).toEqual(expect.any(Number));
    expect(dados.fevereiro).toMatch(/-02$/);
  });

  it("cai para o Brasil onde o IBGE não pesquisa preço", () => {
    const dados = reajuste("TO", "medio");
    expect(dados.nacional).toBe(true);
    expect(dados.area).toBe("Brasil");
    expect(dados.inflacao).toBe(dados.inflacaoBrasil);
    expect(reajuste("DF", "").area).toBe("Brasília");
    expect(reajuste("ES", "").area).toBe("Região metropolitana de Vitória");
  });

  it("escreve o mês por extenso", () => {
    expect(mesPorExtenso("2026-11")).toBe("novembro de 2026");
  });
});

describe("reajuste em frase", () => {
  it("prepara a área e a etapa para entrar numa frase", () => {
    const recife = reajuste("PE", "fundamental");
    expect(recife.onde).toBe("na região metropolitana de Recife");
    expect(recife.itens.find((item) => item.daFicha)?.de).toBe("do ensino fundamental");
    expect(reajuste("DF", "").onde).toBe("em Brasília");
    expect(reajuste("TO", "").onde).toBe("no Brasil");
  });
});
