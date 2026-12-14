// As escolas do Censo Escolar, um arquivo por estado (18 MB no total). Os
// arquivos são lidos do disco sob demanda e ficam em memória: importar o JSON
// faria o TypeScript inferir o tipo de 180 mil linhas. Só roda no servidor.
import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import index from "@/data/escolas/index.json";

import type { Escola } from "./concorrencia";

type Linha = [
  id: number, nome: string, mun: number, rede: number, cat: number, loc: number,
  cre: number, pre: number, ai: number, af: number, med: number, prof: number, eja: number, mat: number, integral: number,
  lat: number | null, lon: number | null,
];

const ufs: Record<string, { escolas: number; comCoordenada: number }> = index.ufs;

/** Ano do censo, total de escolas e quantas o INEP localiza. */
export const escolasMeta = {
  ano: index.ano,
  escolas: index.escolas,
  matriculas: index.matriculas,
  comCoordenada: index.comCoordenada,
};

export function coberturaDaUf(uf: string) {
  const linha = ufs[uf.toUpperCase()];
  return linha && linha.escolas > 0 ? linha.comCoordenada / linha.escolas : null;
}

const memoria = new Map<string, Promise<Escola[]>>();

function ler(uf: string): Promise<Escola[]> {
  return readFile(path.join(process.cwd(), "src", "data", "escolas", `${uf}.json`), "utf8").then((texto) =>
    (JSON.parse(texto) as { escolas: Linha[] }).escolas.map(
      ([id, nome, mun, rede, cat, loc, cre, pre, ai, af, med, prof, eja, mat, integral, lat, lon]) => ({
        id, nome, mun, rede, cat, loc, cre, pre, ai, af, med, prof, eja, mat, integral, lat, lon,
      }),
    ),
  );
}

/** Todas as escolas com matrícula de um estado. */
export function escolasDaUf(uf: string): Promise<Escola[]> {
  const chave = uf.toUpperCase();
  if (!(chave in ufs)) return Promise.resolve([]);
  let leitura = memoria.get(chave);
  if (!leitura) {
    leitura = ler(chave);
    memoria.set(chave, leitura);
    leitura.catch(() => memoria.delete(chave));
  }
  return leitura;
}

/** Uma escola pelo código INEP. O estado sai dos dois primeiros dígitos do código do município. */
export async function escolaPorCodigo(codigo: string | number, uf: string) {
  const id = Number(codigo);
  if (!Number.isInteger(id)) return null;
  return (await escolasDaUf(uf)).find((escola) => escola.id === id) ?? null;
}
