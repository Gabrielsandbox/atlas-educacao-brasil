"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Perguntar ao analista não é uma Server Action: a resposta chega aos poucos
// pela rota /api/assistente (src/lib/assistente/ask.ts).

/** Apaga uma conversa do usuário. */
export async function deleteThread(threadId: string): Promise<{ error?: string }> {
  await getCurrentUser();
  const supabase = await createClient();
  const { error } = await supabase.from("chat_threads").delete().eq("id", threadId);
  if (error) return { error: "Não foi possível apagar a conversa." };
  revalidatePath("/", "layout");
  return {};
}
