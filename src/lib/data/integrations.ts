import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth";
import type { SchoolData } from "@/lib/integracoes/summary";
import { createClient } from "@/lib/supabase/server";

export type Integration = {
  id: string;
  name: string;
  kind: string;
  status: "ativa" | "pausada";
  recordsReceived: number;
  lastReceivedAt: string | null;
  createdAt: string;
  keyPrefix: string | null;
};

type Row = {
  id: string;
  name: string;
  kind: string;
  status: "ativa" | "pausada";
  records_received: number;
  last_received_at: string | null;
  created_at: string;
  integration_keys: { key_prefix: string; revoked_at: string | null }[];
};

/** As integrações da conta, com o começo da chave ativa de cada uma. */
export async function getIntegrations(): Promise<Integration[]> {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("integrations")
    .select("id, name, kind, status, records_received, last_received_at, created_at, integration_keys(key_prefix, revoked_at)")
    .order("created_at")
    .overrideTypes<Row[], { merge: false }>();
  if (error) throw new Error(`Não foi possível ler as integrações: ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    kind: row.kind,
    status: row.status,
    recordsReceived: Number(row.records_received),
    lastReceivedAt: row.last_received_at,
    createdAt: row.created_at,
    keyPrefix: row.integration_keys.find((key) => !key.revoked_at)?.key_prefix ?? null,
  }));
}

/** O resumo dos dados que os sistemas da instituição enviaram. O RLS limita à própria conta. */
export const getSchoolData = cache(async (): Promise<SchoolData> => {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("school_data_summary");
  if (error) throw new Error(`Não foi possível ler os dados da instituição: ${error.message}`);
  return data as SchoolData;
});
