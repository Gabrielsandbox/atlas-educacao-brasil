// O recorte municipal tem mais de 1 MB: este módulo só pode rodar no servidor.
import "server-only";

import coorte from "@/data/coorte-brasil.json";
import rows from "@/data/territorio.json";

export type Municipio = {
  id: string;
  uf: string;
  nome: string;
  mat: number;
  inf: number;
  fund: number;
  med: number;
  prof: number;
  eja: number;
  pub: number;
  priv: number;
  esc: number;
  integral: number;
  p04: number | null;
  p59: number | null;
  p1014: number | null;
  p1517: number | null;
};

const municipios = rows as Municipio[];

export function plain(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function findMunicipio(city: string, uf: string) {
  const name = plain(city);
  if (name.length < 2) return null;
  const inUf = municipios.filter((row) => row.uf === uf.toUpperCase());
  return (
    inUf.find((row) => plain(row.nome) === name) ??
    inUf.find((row) => plain(row.nome).startsWith(name)) ??
    null
  );
}

export function searchMunicipios(query: string, uf?: string) {
  const name = plain(query);
  if (name.length < 2) return [];
  return municipios
    .filter((row) => (uf ? row.uf === uf : true) && plain(row.nome).includes(name))
    .slice(0, 8);
}

export type UfTotal = {
  uf: string;
  mat: number;
  inf: number;
  fund: number;
  med: number;
  prof: number;
  pub: number;
  priv: number;
  esc: number;
  integral: number;
  p04: number;
  p514: number;
  p1517: number;
};

let ufCache: UfTotal[] | null = null;

export function ufTotals() {
  if (ufCache) return ufCache;
  const map = new Map<string, UfTotal>();
  for (const row of municipios) {
    const slot = map.get(row.uf) ?? {
      uf: row.uf,
      mat: 0,
      inf: 0,
      fund: 0,
      med: 0,
      prof: 0,
      pub: 0,
      priv: 0,
      esc: 0,
      integral: 0,
      p04: 0,
      p514: 0,
      p1517: 0,
    };
    slot.mat += row.mat;
    slot.inf += row.inf;
    slot.fund += row.fund;
    slot.med += row.med;
    slot.prof += row.prof;
    slot.pub += row.pub;
    slot.priv += row.priv;
    slot.esc += row.esc;
    slot.integral += row.integral;
    slot.p04 += row.p04 ?? 0;
    slot.p514 += (row.p59 ?? 0) + (row.p1014 ?? 0);
    slot.p1517 += row.p1517 ?? 0;
    map.set(row.uf, slot);
  }
  ufCache = [...map.values()].sort((a, b) => b.mat - a.mat);
  return ufCache;
}

export function coorteBrasil() {
  const groups = Object.fromEntries(coorte.grupos.map((group) => [group.grupo, group.serie]));
  return ["2021", "2022", "2023", "2024", "2025"].map((ano) => {
    const a = (groups["0 a 4 anos"] as Record<string, number> | undefined)?.[ano] ?? 0;
    const b = (groups["5 a 13 anos"] as Record<string, number> | undefined)?.[ano] ?? 0;
    const c = (groups["14 a 17 anos"] as Record<string, number> | undefined)?.[ano] ?? 0;
    return { ano, coorte: a + b + c, p04: a, p513: b, p1417: c };
  });
}

export function localCut(city: string, uf: string) {
  const municipio = findMunicipio(city, uf);
  const estado = ufTotals().find((row) => row.uf === uf.toUpperCase()) ?? null;
  return {
    municipio,
    estado,
    coorteBrasil: coorteBrasil(),
    fontes: {
      matricula: "INEP, microdados do Censo Escolar 2024, soma de QT_MAT_BAS por município. Arquivo atualizado em 08/07/2026. O total nacional fecha em 47.088.922.",
      idadeMunicipal: "IBGE, Censo Demográfico 2022, tabela 9514. 0 a 4, 5 a 9, 10 a 14 e 15 a 17 anos.",
      idadeBrasil: "IBGE, PNAD Contínua anual, tabela 6407, atualizada em 20/04/2026. Pesquisa amostral, em pessoas.",
    },
  };
}
