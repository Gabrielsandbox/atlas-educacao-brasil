"use server";

import { createHash, randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

export type CreatedIntegration = { ok: true; key: string; name: string } | { ok: false; error: string };

/**
 * Cria uma integração por API e a chave dela. A chave aparece uma única vez,
 * na resposta: no banco fica só o hash.
 */
export async function createIntegration(name: string): Promise<CreatedIntegration> {
  const user = await getCurrentUser();
  const clean = name.trim().slice(0, 80);
  if (clean.length < 2) return { ok: false, error: "Dê um nome à integração, como o do sistema que vai enviar os dados." };

  const supabase = await createClient();
  const { data: integration, error } = await supabase
    .from("integrations")
    .insert({ user_id: user.id, name: clean, kind: "api", provider: "api" })
    .select("id")
    .single<{ id: string }>();
  if (error) return { ok: false, error: "Não foi possível criar a integração. Tente de novo em instantes." };

  const key = `mt_${randomBytes(30).toString("base64url")}`;
  const { error: keyError } = await supabase.from("integration_keys").insert({
    integration_id: integration.id,
    user_id: user.id,
    key_prefix: key.slice(0, 9),
    key_hash: createHash("sha256").update(key, "utf8").digest("hex"),
  });
  if (keyError) {
    await supabase.from("integrations").delete().eq("id", integration.id);
    return { ok: false, error: "Não foi possível gerar a chave. Tente de novo em instantes." };
  }

  revalidatePath("/integracoes");
  return { ok: true, key, name: clean };
}

/** Pausa ou reativa. Pausada, a integração recusa os envios, mas os dados ficam. */
export async function setIntegrationStatus(id: string, status: "ativa" | "pausada"): Promise<{ error?: string }> {
  await getCurrentUser();
  if (!UUID.test(id)) return { error: "Integração inválida." };
  const supabase = await createClient();
  const { error } = await supabase.from("integrations").update({ status }).eq("id", id);
  if (error) return { error: "Não foi possível alterar a integração." };
  revalidatePath("/integracoes");
  return {};
}

/** Apaga a integração, a chave e todos os dados que ela enviou. */
export async function deleteIntegration(id: string): Promise<{ error?: string }> {
  await getCurrentUser();
  if (!UUID.test(id)) return { error: "Integração inválida." };
  const supabase = await createClient();
  const { error } = await supabase.from("integrations").delete().eq("id", id);
  if (error) return { error: "Não foi possível apagar a integração." };
  revalidatePath("/", "layout");
  return {};
}
