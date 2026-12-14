import { describe, expect, it } from "vitest";

import map from "@/data/brasil-ufs.json";
import { ufNames } from "@/lib/escola/lugar";
import { ufTotals } from "@/lib/escola/territorio";
import { CLASSES, MAP_METRICS, classBreaks, classOf, ufRows } from "@/lib/market/uf-map";

describe("malha dos estados", () => {
  it("tem os 27 estados, cada um com contorno fechado e ponto de rótulo dentro do desenho", () => {
    expect(map.ufs.map((shape) => shape.uf).sort()).toEqual(Object.keys(ufNames).sort());
    for (const shape of map.ufs) {
      expect(shape.d.startsWith("M"), shape.uf).toBe(true);
      expect(shape.d.endsWith("Z"), shape.uf).toBe(true);
      expect(shape.x, shape.uf).toBeGreaterThan(0);
      expect(shape.x, shape.uf).toBeLessThan(map.largura);
      expect(shape.y, shape.uf).toBeGreaterThan(0);
      expect(shape.y, shape.uf).toBeLessThan(map.altura);
    }
  });
});

describe("números por estado", () => {
  const rows = ufRows(ufTotals(), ufNames);

  it("cobre todos os estados do mapa e fecha com o total nacional do censo", () => {
    expect(rows).toHaveLength(27);
    expect(rows.reduce((sum, row) => sum + row.mat, 0)).toBe(47_088_922);
    expect(rows.every((row) => map.ufs.some((shape) => shape.uf === row.uf))).toBe(true);
  });

  it("calcula as partes em percentual e não deixa a rede passar do total", () => {
    for (const row of rows) {
      expect(row.privShare, row.uf).toBeGreaterThan(0);
      expect(row.privShare, row.uf).toBeLessThan(100);
      expect(row.integralShare, row.uf).toBeGreaterThanOrEqual(0);
      expect(row.integralShare, row.uf).toBeLessThan(100);
      expect(row.pub + row.priv, row.uf).toBe(row.mat);
    }
    const sp = rows.find((row) => row.uf === "SP")!;
    expect(sp.nome).toBe("São Paulo");
    expect(sp.privShare).toBeCloseTo((sp.priv / sp.mat) * 100, 6);
  });

  it("vem em ordem alfabética pelo nome, como no seletor de estado", () => {
    const names = rows.map((row) => row.nome);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "pt-BR")));
  });
});

describe("faixas de cor", () => {
  it("divide por quantil: cada faixa fica com mais ou menos o mesmo número de estados", () => {
    const values = Array.from({ length: 27 }, (_, index) => (index + 1) * 10);
    const breaks = classBreaks(values);
    expect(breaks).toHaveLength(CLASSES);
    expect(breaks[CLASSES - 1]).toBe(270);
    const counts = Array.from({ length: CLASSES }, (_, level) => values.filter((value) => classOf(value, breaks) === level).length);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(27);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });

  it("põe o menor valor na faixa mais clara e o maior na mais escura, em toda métrica", () => {
    const rows = ufRows(ufTotals(), ufNames);
    for (const metric of MAP_METRICS) {
      const values = rows.map((row) => row[metric.id]);
      const breaks = classBreaks(values);
      expect(classOf(Math.min(...values), breaks), metric.id).toBe(0);
      expect(classOf(Math.max(...values), breaks), metric.id).toBe(CLASSES - 1);
    }
  });

  it("não quebra com lista vazia nem com valor acima do último limite", () => {
    expect(classBreaks([])).toEqual([]);
    expect(classOf(5, [])).toBe(0);
    expect(classOf(999, [10, 20, 30])).toBe(2);
  });
});
