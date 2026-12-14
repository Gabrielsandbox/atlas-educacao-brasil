import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/env";
import { MAX_BATCH, isDataset, normalize } from "@/lib/integracoes/schema";

// API de ingestão: POST /api/v1/{turmas|matriculas|interessados|cobrancas}
// Autenticação: Authorization: Bearer <chave da integração>.
// Corpo: { "registros": [ ... ] }, até 1.000 por chamada. Reenviar o mesmo id atualiza.

function fail(status: number, erro: string, detalhe?: string) {
  return NextResponse.json({ erro, ...(detalhe ? { detalhe } : {}) }, { status });
}

export async function POST(request: NextRequest, { params }: RouteContext<"/api/v1/[dataset]">) {
  const { dataset } = await params;
  if (!isDataset(dataset)) {
    return fail(404, "conjunto_desconhecido", "Use turmas, matriculas, interessados ou cobrancas.");
  }

  const key = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!key) return fail(401, "chave_ausente", "Envie o cabeçalho Authorization: Bearer <chave>.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "json_invalido", "O corpo precisa ser JSON.");
  }
  const registros = (body as { registros?: unknown } | null)?.registros;
  if (!Array.isArray(registros)) return fail(400, "corpo_invalido", 'Envie { "registros": [ ... ] }.');
  if (registros.length === 0) return fail(400, "lote_vazio", "Envie ao menos um registro.");
  if (registros.length > MAX_BATCH) return fail(413, "lote_grande", `Envie até ${MAX_BATCH} registros por chamada.`);

  const { records, rejected } = normalize(dataset, registros);

  // A chave é conferida no banco, pelo hash. A função grava na conta dona da chave.
  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("ingest_records", { p_key: key, p_dataset: dataset, p_records: records });
  if (error) return fail(502, "falha_ao_gravar", "Não foi possível gravar agora. Tente de novo.");

  const result = data as { ok: boolean; error?: string; gravados?: number };
  if (!result.ok) {
    if (result.error === "chave_invalida") return fail(401, "chave_invalida", "A chave não existe, foi revogada ou a integração está pausada.");
    return fail(400, result.error ?? "falha_ao_gravar");
  }

  return NextResponse.json({ recebidos: registros.length, gravados: result.gravados ?? 0, rejeitados: rejected });
}
