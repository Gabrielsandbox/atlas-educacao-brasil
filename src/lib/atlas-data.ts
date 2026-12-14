export type SectionId =
  | "escola"
  | "panorama"
  | "basica"
  | "superior"
  | "profissional"
  | "qualidade"
  | "financiamento"
  | "territorio";

export const sections: { id: SectionId; label: string; kicker: string }[] = [
  { id: "escola", label: "Minha escola", kicker: "Ficha + censo" },
  { id: "panorama", label: "Panorama", kicker: "Corte 2025" },
  { id: "basica", label: "Educação básica", kicker: "Censo Escolar" },
  { id: "superior", label: "Ensino superior", kicker: "Censo Superior" },
  { id: "profissional", label: "Profissional", kicker: "EPT + PNP" },
  { id: "qualidade", label: "Qualidade", kicker: "IDEB" },
  { id: "financiamento", label: "Financiamento", kicker: "FUNDEB" },
  { id: "territorio", label: "Território", kicker: "Município" },
];

export const overview = {
  basica: 46_018_380,
  escolas: 178_766,
  superior: 10_639_174,
  ies: 2_550,
  idebAi: 6.3,
  idebAf: 5.3,
  idebEm: 4.5,
  ept: 3_187_976,
  fundeb: 325_500_000_000,
};

export const seriesBasica = [
  { ano: "2021", publica: 38_532_056, privada: 8_136_345, total: 46_668_401 },
  { ano: "2022", publica: 38_382_028, privada: 9_000_046, total: 47_382_074 },
  { ano: "2023", publica: 37_881_305, privada: 9_423_327, total: 47_304_632 },
  { ano: "2024", publica: 37_571_090, privada: 9_517_832, total: 47_088_922 },
  { ano: "2025", publica: 36_772_996, privada: 9_245_384, total: 46_018_380 },
];

export const seriesSuperior = [
  { ano: "2015", total: 8_033_000, ead: 1_400_000, presencial: 6_633_000 },
  { ano: "2018", total: 8_600_000, ead: 2_200_000, presencial: 6_400_000 },
  { ano: "2020", total: 8_700_000, ead: 3_000_000, presencial: 5_700_000 },
  { ano: "2022", total: 9_200_000, ead: 3_800_000, presencial: 5_400_000 },
  { ano: "2023", total: 9_977_217, ead: 4_800_000, presencial: 5_177_217 },
  { ano: "2024", total: 10_226_873, ead: 5_189_391, presencial: 5_037_482 },
  { ano: "2025", total: 10_639_174, ead: 5_460_000, presencial: 5_130_000 },
];

export const ideb = [
  { etapa: "Anos iniciais", y2023: 6.0, y2025: 6.3, meta: 6.0 },
  { etapa: "Anos finais", y2023: 5.0, y2025: 5.3, meta: 5.5 },
  { etapa: "Ensino médio", y2023: 4.3, y2025: 4.5, meta: 5.2 },
];

export const ufBasica = [
  { uf: "SP", matriculas: 7_800_000, ideb: 6.6 },
  { uf: "MG", matriculas: 4_200_000, ideb: 6.6 },
  { uf: "BA", matriculas: 3_100_000, ideb: 5.7 },
  { uf: "RJ", matriculas: 2_800_000, ideb: 6.1 },
  { uf: "PR", matriculas: 2_200_000, ideb: 7.0 },
  { uf: "RS", matriculas: 2_100_000, ideb: 6.3 },
  { uf: "PE", matriculas: 1_900_000, ideb: 6.0 },
  { uf: "CE", matriculas: 1_800_000, ideb: 6.8 },
  { uf: "PA", matriculas: 1_700_000, ideb: 5.6 },
  { uf: "MA", matriculas: 1_500_000, ideb: 5.7 },
  { uf: "SC", matriculas: 1_400_000, ideb: 6.7 },
  { uf: "GO", matriculas: 1_300_000, ideb: 6.5 },
  { uf: "AM", matriculas: 900_000, ideb: 5.5 },
  { uf: "ES", matriculas: 700_000, ideb: 6.6 },
  { uf: "DF", matriculas: 500_000, ideb: 6.4 },
];

export const profissional = {
  total: 3_187_976,
  crescimento5a: 68.4,
  estadual: 81.7,
  federal: 15.4,
  municipal: 2.8,
  integracaoEm: 20.1,
  base2021: 1_892_458,
};

export const financiamento = {
  receita: 325_500_000_000,
  uniao: 56_500_000_000,
  vaaf: 5_669.79,
  vaat: 8_020.77,
  fies: 158_000,
  prouni: 456_000,
};

export function mi(n: number, digits = 1) {
  return `${(n / 1_000_000).toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} mi`;
}

export function bi(n: number) {
  return `R$ ${(n / 1_000_000_000).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} bi`;
}

export function compact(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
  if (n >= 1_000) return `${(n / 1_000).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} mil`;
  return n.toLocaleString("pt-BR");
}

export function int(n: number) {
  return n.toLocaleString("pt-BR");
}

export function brl(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
