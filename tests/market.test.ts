import { describe, expect, it } from "vitest";

import { formatBillionsBrl, formatCount, formatDelta, formatMillions, formatRelative } from "@/lib/format";
import {
  basicaHeadline,
  financiamentoHeadline,
  panoramaHeadline,
  profissionalHeadline,
  qualidadeHeadline,
  superiorHeadline,
} from "@/lib/market/headlines";
import { statusNote } from "@/lib/market/presentation";
import {
  byTerritory,
  latestYear,
  percentChange,
  previous,
  seriesOf,
  share,
  valueOf,
  yearsOf,
  type Observation,
} from "@/lib/market/series";
import { buildSnapshot } from "@/lib/market/snapshot";
import { safeNextPath } from "@/lib/navigation";

function obs(indicator: string, year: number, dimension: string, value: number, extra: Partial<Observation> = {}): Observation {
  return { indicator, territory: "BR", year, dimension, value, status: "oficial", note: null, ...extra };
}

const ROWS: Observation[] = [
  obs("matriculas_superior", 2022, "total", 9_200_000, { status: "reconstrucao" }),
  obs("matriculas_superior", 2022, "ead", 3_800_000, { status: "reconstrucao" }),
  obs("matriculas_superior", 2024, "total", 10_226_873),
  obs("matriculas_superior", 2024, "ead", 5_189_391),
  obs("matriculas_superior", 2025, "total", 10_639_174),
  obs("matriculas_superior", 2023, "ead", 4_800_000, { status: "aproximado" }),
  obs("matriculas_superior", 2025, "ead", 5_460_000, { status: "aproximado" }),
  obs("matriculas_basica", 2025, "total", 7_800_000, { territory: "SP" }),
  obs("matriculas_basica", 2025, "total", 46_018_380),
];

describe("series", () => {
  it("lê valores e anos do recorte nacional por padrão", () => {
    expect(valueOf(ROWS, { indicator: "matriculas_basica", year: 2025 })).toBe(46_018_380);
    expect(yearsOf(ROWS, "matriculas_superior")).toEqual([2022, 2023, 2024, 2025]);
    expect(latestYear(ROWS, "matriculas_superior", "ead")).toBe(2025);
    expect(valueOf(ROWS, { indicator: "matriculas_superior", year: 2023 })).toBeUndefined();
  });

  it("monta a série com uma coluna por dimensão", () => {
    expect(seriesOf(ROWS, "matriculas_superior", ["total", "ead"])[0]).toEqual({ year: 2022, total: 9_200_000, ead: 3_800_000 });
  });

  it("acha o ponto anterior mesmo quando os anos não são consecutivos", () => {
    expect(previous(ROWS, { indicator: "matriculas_superior", year: 2024 })?.year).toBe(2022);
    expect(previous(ROWS, { indicator: "matriculas_superior", dimension: "ead", year: 2024 })?.year).toBe(2023);
    expect(previous(ROWS, { indicator: "matriculas_superior", year: 2022 })).toBeUndefined();
  });

  it("calcula variação e participação sem dividir por zero", () => {
    expect(percentChange(110, 100)).toBeCloseTo(10);
    expect(percentChange(110, undefined)).toBeUndefined();
    expect(percentChange(110, 0)).toBeUndefined();
    expect(share(1, 4)).toBe(25);
  });

  it("separa os estados do total nacional", () => {
    expect([...byTerritory(ROWS, "matriculas_basica", 2025)]).toEqual([["SP", 7_800_000]]);
  });

  it("explica na nota os anos que não são oficiais", () => {
    expect(statusNote(ROWS, "matriculas_superior")).toBe(
      "Os valores de 2022 foram reconstruídos a partir das notas estatísticas. Parte dos valores de 2023 e 2025 está arredondada.",
    );
    expect(statusNote(ROWS, "matriculas_basica")).toBeUndefined();
  });

  it("resume o mercado só com o que tem dado", () => {
    expect(buildSnapshot(ROWS).map((item) => [item.label, item.value])).toEqual([
      ["Educação básica", "46,0 mi"],
      ["Ensino superior", "10,6 mi"],
    ]);
  });
});

describe("formatação", () => {
  it("usa o padrão brasileiro", () => {
    expect(formatMillions(46_018_380)).toBe("46,0 mi");
    expect(formatBillionsBrl(325_500_000_000)).toBe("R$ 325,5 bi");
    expect(formatCount(456_000)).toBe("456 mil");
    expect(formatCount(178_766)).toBe("179 mil");
    expect(formatCount(2_550)).toBe("2.550");
    expect(formatDelta(-2.27)).toBe("−2,3%");
    expect(formatDelta(0.3, 1, "")).toBe("+0,3");
  });

  it("descreve o tempo decorrido", () => {
    const now = new Date("2026-12-12T12:00:00Z");
    expect(formatRelative("2026-12-12T11:55:00Z", now)).toBe("há 5 min");
    expect(formatRelative("2026-12-12T09:00:00Z", now)).toBe("há 3 h");
    expect(formatRelative("2026-12-11T09:00:00Z", now)).toBe("ontem");
    expect(formatRelative("2026-12-01T15:00:00Z", now)).toBe("1 de dez");
  });
});

describe("manchetes", () => {
  it("acompanham os dados", () => {
    expect(panoramaHeadline({ latest: 46, previous: 47 }, { latest: 10.6, previous: 10.2, isRecord: true })).toBe(
      "A base encolhe. O superior bate recorde.",
    );
    expect(basicaHeadline(2025, { latest: 46_018_380, previous: 47_088_922 })).toBe(
      "A educação básica perdeu 1,07 milhão de matrículas em 2025.",
    );
    expect(basicaHeadline(2022, { latest: 47_382_074, previous: 46_668_401 })).toBe(
      "A educação básica ganhou 714 mil matrículas em 2022.",
    );
    expect(superiorHeadline(2025, 51.3)).toBe("A distância já responde por 51,3% das matrículas.");
    expect(profissionalHeadline({ year: 2021, value: 1_892_458 }, { year: 2025, value: 3_187_976 })).toBe(
      "De 1,89 para 3,19 milhões entre 2021 e 2025.",
    );
    expect(
      qualidadeHeadline([
        { subject: "os anos iniciais", plural: true, value: 6.3, target: 6.0 },
        { subject: "os anos finais", plural: true, value: 5.3, target: 5.5 },
      ]),
    ).toBe("Só os anos iniciais atingiram a meta.");
    expect(financiamentoHeadline(2025, 325_500_000_000, true)).toBe("R$ 325,5 bi estimados para o FUNDEB em 2025.");
    expect(financiamentoHeadline(2025, 325_500_000_000, false)).toBe("R$ 325,5 bi para o FUNDEB em 2025.");
  });
});

describe("safeNextPath", () => {
  it("só aceita caminhos internos", () => {
    expect(safeNextPath("/mercado/basica?ano=2024")).toBe("/mercado/basica?ano=2024");
    expect(safeNextPath("https://evil.example")).toBe("/assistente");
    expect(safeNextPath("//evil.example")).toBe("/assistente");
    expect(safeNextPath("/\\evil.example")).toBe("/assistente");
    expect(safeNextPath(undefined)).toBe("/assistente");
    expect(safeNextPath("/")).toBe("/assistente");
  });
});
