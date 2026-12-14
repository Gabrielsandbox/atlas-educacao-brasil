import "server-only";

import { getCurrentUser } from "@/lib/auth";
import type { Observation } from "@/lib/market/series";
import { createClient } from "@/lib/supabase/server";

type ObservationRow = {
  territory_code: string;
  year: number;
  dimension: string;
  value: number;
  status: Observation["status"];
  note: string | null;
  indicators: { slug: string };
};

/** Todas as observações dos indicadores pedidos. */
export async function getObservations(indicators: string[]): Promise<Observation[]> {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("observations")
    .select("territory_code, year, dimension, value, status, note, indicators!inner(slug)")
    .in("indicators.slug", indicators)
    .order("year")
    .overrideTypes<ObservationRow[], { merge: false }>();
  if (error) throw new Error(`Não foi possível ler os indicadores: ${error.message}`);

  return data.map((row) => ({
    indicator: row.indicators.slug,
    territory: row.territory_code,
    year: row.year,
    dimension: row.dimension,
    value: Number(row.value),
    status: row.status,
    note: row.note,
  }));
}

export type Territory = { code: string; name: string; region: string | null };

export async function getStates(): Promise<Territory[]> {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("territories")
    .select("code, name, region")
    .eq("kind", "uf")
    .order("name")
    .overrideTypes<Territory[], { merge: false }>();
  if (error) throw new Error(`Não foi possível ler os territórios: ${error.message}`);
  return data;
}

export type IndicatorMatch = { slug: string; name: string; segment: string; description: string | null };

/** Indicadores cujo nome ou descrição contém o termo. */
export async function searchIndicators(term: string): Promise<IndicatorMatch[]> {
  await getCurrentUser();
  // Vírgulas, parênteses e curingas têm significado no filtro `or` do PostgREST.
  const safe = term.replace(/[,()%*\\]/g, " ").trim();
  if (!safe) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("indicators")
    .select("slug, name, segment, description")
    .or(`name.ilike.%${safe}%,description.ilike.%${safe}%`)
    .order("name")
    .overrideTypes<IndicatorMatch[], { merge: false }>();
  if (error) throw new Error(`Não foi possível buscar indicadores: ${error.message}`);
  return data;
}

export type DataSource = {
  slug: string;
  name: string;
  publisher: string;
  segment: string;
  kind: string;
  url: string | null;
  coverage: string | null;
  format: string | null;
  update_frequency: string | null;
  notes: string | null;
};

export async function getDataSources(): Promise<DataSource[]> {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("data_sources")
    .select("slug, name, publisher, segment, kind, url, coverage, format, update_frequency, notes")
    .order("segment")
    .order("name")
    .overrideTypes<DataSource[], { merge: false }>();
  if (error) throw new Error(`Não foi possível ler as fontes: ${error.message}`);
  return data;
}
