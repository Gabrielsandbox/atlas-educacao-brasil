// Quem vai chegar: os nascimentos de cada ano viram a turma de entrada de cada
// etapa alguns anos depois. A fonte é o Registro Civil do IBGE por município
// de residência da mãe. A conta ignora mudança de cidade e a parte das crianças
// que vai para a outra rede: é o tamanho da geração, não a matrícula.
import "server-only";

import dados from "@/data/nascimentos.json";

const anos: number[] = dados.anos;
const municipios = dados.municipios as Record<string, (number | null)[]>;

export const nascimentosFonte = dados.fonte;

/** Idade de entrada de cada etapa: quem nasce no ano N entra no ano N + idade. */
export const ENTRADAS = [
  { id: "infantil", label: "Pré-escola", turma: "pré-escola", idade: 4 },
  { id: "fundamental", label: "1º ano do fundamental", turma: "1º ano", idade: 6 },
  { id: "fundamental2", label: "6º ano do fundamental", turma: "6º ano", idade: 11 },
  { id: "medio", label: "1ª série do médio", turma: "1ª série do médio", idade: 15 },
] as const;

export type EntradaId = (typeof ENTRADAS)[number]["id"];

export type Turma = { entrada: number; nascimento: number; nascidos: number; variacao: number | null };

export type Chegada = {
  serie: { ano: number; nascidos: number }[];
  /** Variação entre o primeiro e o último ano da série. */
  variacaoSerie: number | null;
  entradas: { id: EntradaId; label: string; turma: string; idade: number; turmas: Turma[] }[];
};

const variacao = (valor: number, base: number | undefined) => (base && base > 0 ? valor / base - 1 : null);

/** Nascidos vivos por ano no município, sem os anos em que o IBGE não publicou o dado. */
export function nascimentosDe(municipio: string) {
  const linha = municipios[municipio];
  if (!linha) return [];
  return anos.flatMap((ano, i) => (linha[i] === null ? [] : [{ ano, nascidos: linha[i] as number }]));
}

/** A série de nascimentos do município e as turmas de entrada que ela anuncia, a partir do ano dado. */
export function chegada(municipio: string, anoAtual: number): Chegada | null {
  const serie = nascimentosDe(municipio);
  if (serie.length < 2) return null;
  const porAno = new Map(serie.map((ponto) => [ponto.ano, ponto.nascidos]));

  const entradas = ENTRADAS.map((entrada) => {
    const turmas: Turma[] = [];
    // A referência é a turma que entrou neste ano; sem ela, a primeira que a série alcança.
    let base = porAno.get(anoAtual - entrada.idade);
    for (let ano = anoAtual; ano <= anos[anos.length - 1] + entrada.idade; ano += 1) {
      const nascidos = porAno.get(ano - entrada.idade);
      if (nascidos === undefined) continue;
      if (base === undefined) base = nascidos;
      turmas.push({ entrada: ano, nascimento: ano - entrada.idade, nascidos, variacao: ano === anoAtual ? null : variacao(nascidos, base) });
    }
    return { ...entrada, turmas };
  }).filter((entrada) => entrada.turmas.length >= 2);

  return {
    serie,
    variacaoSerie: variacao(serie[serie.length - 1].nascidos, serie[0].nascidos),
    entradas,
  };
}

/** A etapa de entrada que mais interessa ao nível de ensino da ficha. */
export function entradaDaFicha(teachingLevel: string): EntradaId {
  if (teachingLevel === "infantil") return "infantil";
  if (teachingLevel === "medio") return "medio";
  return "fundamental";
}
