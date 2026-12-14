// Reajuste: o IPCA de educação do IBGE, por etapa, na área pesquisada mais
// próxima da escola. O IBGE só pesquisa preço em 16 áreas (dez regiões
// metropolitanas e seis capitais); fora delas a referência é o Brasil.
import "server-only";

import dados from "@/data/ipca-educacao.json";

type Area = { id: string; nome: string; nivel: string; mensal: Record<string, (number | null)[]>; acum12: Record<string, (number | null)[]> };

const areas = dados.areas as Area[];
const meses: string[] = dados.meses;
const brasil = areas.find((area) => area.id === "1") as Area;

export const ipcaFonte = dados.fonte;

const ITENS = [
  { id: "creche", label: "Creche", de: "da creche", niveis: ["infantil"] },
  { id: "pre", label: "Pré-escola", de: "da pré-escola", niveis: ["infantil"] },
  { id: "fundamental", label: "Ensino fundamental", de: "do ensino fundamental", niveis: ["fundamental"] },
  { id: "medio", label: "Ensino médio", de: "do ensino médio", niveis: ["medio"] },
  { id: "tecnico", label: "Curso técnico", de: "do curso técnico", niveis: ["ept"] },
  { id: "superior", label: "Ensino superior", de: "do ensino superior", niveis: ["superior"] },
  { id: "pos", label: "Pós-graduação", de: "da pós-graduação", niveis: ["superior"] },
] as const;

export type ItemReajuste = {
  id: string;
  label: string;
  /** Para escrever frase: "do ensino fundamental". */
  de: string;
  /** Alta acumulada em 12 meses na área, em %. */
  acum12: number | null;
  /** O mesmo no Brasil. */
  brasil: number | null;
  /** Variação do último fevereiro, mês em que as mensalidades são reajustadas. */
  fevereiro: number | null;
  /** É a etapa da ficha. */
  daFicha: boolean;
};

export type Reajuste = {
  area: string;
  /** A área dentro de uma frase: "na região metropolitana de Recife", "em Brasília", "no Brasil". */
  onde: string;
  /** A área é o país inteiro: o IBGE não pesquisa preço no estado da ficha. */
  nacional: boolean;
  /** Mês mais recente, como "2026-11". */
  mes: string;
  fevereiro: string | null;
  inflacao: number | null;
  inflacaoBrasil: number | null;
  itens: ItemReajuste[];
};

const ultimo = (serie: (number | null)[] | undefined) => (serie && serie.length > 0 ? serie[serie.length - 1] : null);

function nomeDaArea(area: Area) {
  const cidade = area.nome.replace(/ - [A-Z]{2}$/, "");
  if (area.nivel === "N1") return "Brasil";
  return area.nivel === "N7" ? `Região metropolitana de ${cidade.replace(/^Grande /, "")}` : cidade;
}

/** O IPCA de educação para o estado e o nível de ensino da ficha. */
export function reajuste(uf: string, teachingLevel: string): Reajuste {
  const area = areas.find((item) => item.nome.endsWith(` - ${uf.toUpperCase()}`)) ?? brasil;
  const indiceFevereiro = meses.findLastIndex((mes) => mes.endsWith("-02"));
  return {
    area: nomeDaArea(area),
    onde: area === brasil ? "no Brasil" : area.nivel === "N7" ? `na r${nomeDaArea(area).slice(1)}` : `em ${nomeDaArea(area)}`,
    nacional: area === brasil,
    mes: meses[meses.length - 1],
    fevereiro: indiceFevereiro >= 0 ? meses[indiceFevereiro] : null,
    inflacao: ultimo(area.acum12.geral),
    inflacaoBrasil: ultimo(brasil.acum12.geral),
    itens: ITENS.map((item) => ({
      id: item.id,
      label: item.label,
      de: item.de,
      acum12: ultimo(area.acum12[item.id]),
      brasil: ultimo(brasil.acum12[item.id]),
      fevereiro: indiceFevereiro >= 0 ? (area.mensal[item.id]?.[indiceFevereiro] ?? null) : null,
      daFicha: (item.niveis as readonly string[]).includes(teachingLevel),
    })),
  };
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2026-11" vira "novembro de 2026". */
export function mesPorExtenso(mes: string) {
  const [ano, numero] = mes.split("-");
  return `${MESES[Number(numero) - 1]} de ${ano}`;
}
