// O recorte municipal tem mais de 1 MB: este módulo só pode rodar no servidor.
import "server-only";

import type { Profile } from "@/lib/escola/account";
import rowsSource from "@/data/territorio.json";
import { int } from "@/lib/escola/atlas-data";
import { cite } from "@/lib/escola/fontes";
import { findMunicipio, ufTotals, type Municipio, type UfTotal } from "@/lib/escola/territorio";

export const ufNames: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AM: "Amazonas", AP: "Amapá", BA: "Bahia", CE: "Ceará",
  DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MG: "Minas Gerais",
  MS: "Mato Grosso do Sul", MT: "Mato Grosso", PA: "Pará", PB: "Paraíba", PE: "Pernambuco",
  PI: "Piauí", PR: "Paraná", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RO: "Rondônia",
  RR: "Roraima", RS: "Rio Grande do Sul", SC: "Santa Catarina", SE: "Sergipe", SP: "São Paulo",
  TO: "Tocantins",
};

export type Band = {
  id: "inf" | "fund" | "med";
  stage: string;
  ageLabel: string;
  enrolled: number;
  age: number;
};

export type PlaceAction = {
  title: string;
  move: string;
  why: string;
  source: string;
};

export type CityGap = {
  nome: string;
  uf: string;
  enrolled: number;
  age: number;
};

export type PlaceReading = {
  cityLabel: string;
  uf: string;
  stateName: string;
  municipio: Municipio | null;
  estado: UfTotal | null;
  cityBands: Band[];
  stateBands: Band[];
  gaps: CityGap[];
  gapStage: string;
  actions: PlaceAction[];
};

const stages = [
  { id: "inf" as const, stage: "Educação infantil", ageLabel: "0 a 4 anos" },
  { id: "fund" as const, stage: "Fundamental", ageLabel: "5 a 14 anos" },
  { id: "med" as const, stage: "Ensino médio", ageLabel: "15 a 17 anos" },
];

function cityNumbers(row: Municipio, id: Band["id"]) {
  if (id === "inf") return { enrolled: row.inf, age: row.p04 ?? 0 };
  if (id === "fund") return { enrolled: row.fund, age: (row.p59 ?? 0) + (row.p1014 ?? 0) };
  return { enrolled: row.med, age: row.p1517 ?? 0 };
}

function stateNumbers(row: UfTotal, id: Band["id"]) {
  if (id === "inf") return { enrolled: row.inf, age: row.p04 };
  if (id === "fund") return { enrolled: row.fund, age: row.p514 };
  return { enrolled: row.med, age: row.p1517 };
}

export function ratio(enrolled: number, age: number) {
  if (!age) return null;
  return enrolled / age;
}

export function reading(enrolled: number, age: number) {
  const value = ratio(enrolled, age);
  if (value == null) return "sem população nesta faixa";
  if (value < 0.75) return "a idade ainda não está na escola";
  if (value < 1) return "a matrícula chega perto da idade";
  return "a matrícula já passa da idade";
}

function loosest(bands: Band[]) {
  return bands
    .filter((band) => band.age > 0 && band.enrolled / band.age < 0.75)
    .sort((a, b) => a.enrolled / a.age - b.enrolled / b.age)[0] ?? null;
}

function gapsFor(uf: string, id: Band["id"], excludeId?: string): CityGap[] {
  return (rowsSource as Municipio[])
    .filter((row) => row.uf === uf && row.id !== excludeId)
    .map((row) => ({ nome: row.nome, uf: row.uf, ...cityNumbers(row, id) }))
    .filter((row) => row.age >= 2000 && row.enrolled / row.age < 0.75)
    .sort((a, b) => b.age - b.enrolled - (a.age - a.enrolled))
    .slice(0, 5);
}

export function placeReading(profile: Profile): PlaceReading {
  const uf = profile.state.toUpperCase();
  const municipio = findMunicipio(profile.city, uf);
  const estado = ufTotals().find((row) => row.uf === uf) ?? null;
  const stateName = ufNames[uf] ?? uf;
  const cityBands = municipio
    ? stages.map((stage) => ({ ...stage, ...cityNumbers(municipio, stage.id) }))
    : [];
  const stateBands = estado
    ? stages.map((stage) => ({ ...stage, ...stateNumbers(estado, stage.id) }))
    : [];
  const cityOpen = loosest(cityBands);
  const stateOpen = loosest(stateBands);
  const gaps = stateOpen ? gapsFor(uf, stateOpen.id, municipio?.id) : [];
  const actions: PlaceAction[] = [];
  const source = `${cite.censo2024} · ${cite.ibgeMun}`;

  if (municipio && cityOpen) {
    const left = cityOpen.age - cityOpen.enrolled;
    actions.push({
      title: `Em ${municipio.nome}, a folga é ${cityOpen.stage.toLowerCase()}`,
      move: `Se for abrir oferta, abra ${cityOpen.stage.toLowerCase()} aqui. As outras idades do município já estão mais perto da matrícula.`,
      why: `${int(cityOpen.age)} pessoas de ${cityOpen.ageLabel} e ${int(cityOpen.enrolled)} matrículas. A diferença é ${int(left)}. A idade é 2022. A matrícula é 2024. Não é taxa de atendimento.`,
      source,
    });
  } else if (municipio) {
    actions.push({
      title: `${municipio.nome} não pede etapa nova`,
      move: "A matrícula da cidade já está na ordem da idade. Não abra série por causa da média do estado.",
      why: cityBands
        .map((band) => `${band.stage}: ${int(band.enrolled)} matrículas para ${int(band.age)} pessoas de ${band.ageLabel}`)
        .join(". "),
      source,
    });
  }

  if (stateOpen && estado) {
    const local = municipio ? ` Em ${municipio.nome}, essa etapa ${cityOpen?.id === stateOpen.id ? "também" : "não"} é a mais folgada.` : "";
    actions.push({
      title: `No estado, a folga é ${stateOpen.stage.toLowerCase()}`,
      move:
        profile.segment === "rede"
          ? `Se for abrir unidade em ${stateName}, olhe os municípios onde a idade de ${stateOpen.ageLabel} passa a matrícula. Não use a média do estado como se fosse a sua cidade.`
          : `A média de ${stateName} não é a sua praça. A folga do estado está em outros municípios.`,
      why: `${stateName}: ${int(stateOpen.enrolled)} matrículas de ${stateOpen.stage.toLowerCase()} para ${int(stateOpen.age)} pessoas de ${stateOpen.ageLabel}.${local}`,
      source,
    });
  }

  if (municipio && estado && municipio.mat && estado.mat) {
    const cityShare = municipio.priv / municipio.mat;
    const stateShare = estado.priv / estado.mat;
    if (cityShare + 0.08 < stateShare) {
      actions.push({
        title: `${municipio.nome} é mais pública que ${stateName}`,
        move: "Não copie o preço da média do estado. Na sua cidade a rede privada pesa menos.",
        why: `Privada em ${municipio.nome}: ${int(municipio.priv)} de ${int(municipio.mat)} matrículas. No estado: ${int(estado.priv)} de ${int(estado.mat)}.`,
        source: cite.censo2024,
      });
    }
  }

  return {
    cityLabel: municipio?.nome || profile.city || "Cidade não informada",
    uf,
    stateName,
    municipio,
    estado,
    cityBands,
    stateBands,
    gaps,
    gapStage: stateOpen?.stage ?? "",
    actions: actions.slice(0, 3),
  };
}

export function spineLine(place: PlaceReading) {
  const open = place.cityBands.find((band) => band.age > 0 && band.enrolled / band.age < 0.75);
  if (open) return `${place.cityLabel}: a idade de ${open.ageLabel} ainda não está na escola.`;
  if (place.municipio) return `${place.cityLabel}: a matrícula já está na ordem da idade.`;
  if (place.estado) return `${place.stateName}: a cidade da ficha não bateu, a leitura fica no estado.`;
  return "A ficha ainda não tem uma cidade que a base reconheça.";
}

export function placeBrief(profile: Profile) {
  const place = placeReading(profile);
  if (!place.estado && !place.municipio) return "Cidade e UF da ficha não bateram com a base.";
  const line = (scope: string, bands: Band[]) =>
    bands.map((band) => `${scope} ${band.stage}: ${band.enrolled} matrículas, ${band.age} pessoas (${band.ageLabel}), ${reading(band.enrolled, band.age)}`).join("\n");
  return [
    line(place.cityLabel, place.cityBands),
    line(place.stateName, place.stateBands),
    place.gaps.length
      ? `Municípios de ${place.stateName} com mais folga em ${place.gapStage}: ${place.gaps.map((gap) => `${gap.nome} (${gap.age - gap.enrolled} a mais na idade)`).join(", ")}`
      : "",
    place.actions.map((action) => `Ação: ${action.title}. ${action.move}`).join("\n"),
  ]
    .filter(Boolean)
    .join("\n");
}
