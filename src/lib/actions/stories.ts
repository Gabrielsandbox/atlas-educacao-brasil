"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Salva ou remove um assunto dos salvos do usuário. */
export async function setStorySaved(storyId: number, saved: boolean): Promise<{ error?: string }> {
  const user = await getCurrentUser();
  if (!Number.isSafeInteger(storyId) || storyId <= 0) return { error: "Assunto inválido." };

  const supabase = await createClient();
  const { error } = saved
    ? await supabase
        .from("saved_stories")
        .upsert({ user_id: user.id, story_id: storyId }, { onConflict: "user_id,story_id", ignoreDuplicates: true })
    : await supabase.from("saved_stories").delete().eq("user_id", user.id).eq("story_id", storyId);

  if (error) return { error: "Não foi possível atualizar os salvos. Tente de novo." };
  revalidatePath("/salvos");
  return {};
}
