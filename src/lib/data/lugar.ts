import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth";
import type { Profile } from "@/lib/escola/account";
import { buscarEscolas, concorrencia, etapasDaFicha, RAIO_PADRAO, RAIOS, type Concorrencia, type Escola } from "@/lib/escola/concorrencia";
import { coberturaDaUf, escolasDaUf } from "@/lib/escola/escolas";
import type { Municipio } from "@/lib/escola/territorio";
import { createClient } from "@/lib/supabase/server";

/** Código INEP que o usuário ligou à ficha, ou null. */
export const getSchoolCode = cache(async (): Promise<string | null> => {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("institution_profiles").select("inep_code").maybeSingle<{ inep_code: string | null }>();
  if (error) throw new Error(`Não foi possível ler a escola ligada à ficha: ${error.message}`);
  return data?.inep_code ?? null;
});

export function pickRaio(valor: string | string[] | undefined) {
  const numero = Number(Array.isArray(valor) ? valor[0] : valor);
  return (RAIOS as readonly number[]).includes(numero) ? numero : RAIO_PADRAO;
}

export type CompetitionView =
  | { status: "sem-etapa" }
  | { status: "sem-municipio" }
  | {
      status: "ok";
      municipio: Municipio;
      leitura: Concorrencia;
      /** A escola da ficha no censo, mesmo que não ofereça as etapas da leitura. */
      ligada: Escola | null;
      /** O código ligado é de uma escola de outra cidade: a ficha mudou depois. */
      ligacaoAntiga: boolean;
      /** Escolas da cidade com nome parecido, para o usuário apontar a dele. */
      candidatas: Escola[];
      busca: string;
      /** Parte das escolas do estado que o INEP localiza. */
      cobertura: number | null;
    };

/** A leitura de concorrência da ficha: no raio da escola ligada, ou no município. */
export async function getCompetition(profile: Profile, municipio: Municipio | null, raio: number, busca: string): Promise<CompetitionView> {
  const etapas = etapasDaFicha(profile.teachingLevel);
  if (etapas.length === 0) return { status: "sem-etapa" };
  if (!municipio) return { status: "sem-municipio" };

  const [escolas, codigo] = await Promise.all([escolasDaUf(municipio.uf), getSchoolCode()]);
  const codigoMunicipio = Number(municipio.id);
  const achada = codigo ? (escolas.find((escola) => escola.id === Number(codigo)) ?? null) : null;
  const ligada = achada && achada.mun === codigoMunicipio ? achada : null;

  return {
    status: "ok",
    municipio,
    leitura: concorrencia({ escolas, municipio: codigoMunicipio, etapas, propria: ligada, raioKm: raio }),
    ligada,
    ligacaoAntiga: Boolean(codigo) && !ligada,
    candidatas: ligada ? [] : buscarEscolas(escolas, codigoMunicipio, busca || profile.institutionName),
    busca,
    cobertura: coberturaDaUf(municipio.uf),
  };
}
