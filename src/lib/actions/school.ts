"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { plans } from "@/lib/escola/account";
import { parseProfile, toRow } from "@/lib/escola/profile";
import { HOME_PATH } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";

const PROFILE_FIELDS = [
  "segment", "institutionName", "teachingLevel", "roleTitle", "city", "state", "address", "neighborhood",
  "courses", "hours", "dependence", "enrollment", "tuition", "occupancy",
] as const;

/** Salva a ficha da instituição. Na primeira vez, leva à tela do dia. */
export async function saveProfile(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();

  const input: Record<string, string> = { shifts: form.getAll("shifts").map(String).join(",") };
  for (const field of PROFILE_FIELDS) input[field] = String(form.get(field) ?? "");

  const parsed = parseProfile(input);
  if (parsed.errors) return { fieldErrors: parsed.errors, values: input };

  const supabase = await createClient();
  const { data: existing } = await supabase.from("institution_profiles").select("user_id").maybeSingle();
  const { error } = await supabase
    .from("institution_profiles")
    .upsert({ user_id: user.id, ...toRow(parsed.profile), updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return { error: "Não foi possível salvar a ficha. Tente de novo em instantes.", values: input };

  // A ficha muda a leitura inteira: lugar, ações, marketing, ferramentas e o resumo no topo.
  revalidatePath("/", "layout");
  if (!existing) redirect(HOME_PATH);
  return { message: "Ficha salva.", values: input };
}

/** Registra o plano escolhido. Ainda não há cobrança: fica à espera do provedor de pagamento. */
export async function savePlanIntent(planCode: string, billingInterval: string): Promise<{ error?: string }> {
  const user = await getCurrentUser();
  if (!plans.some((plan) => plan.id === planCode)) return { error: "Plano inválido." };
  if (billingInterval !== "mensal" && billingInterval !== "anual") return { error: "Intervalo inválido." };

  const supabase = await createClient();
  const { error } = await supabase.from("plan_intents").upsert(
    {
      user_id: user.id,
      plan_code: planCode,
      billing_interval: billingInterval,
      status: "aguardando_provedor",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) return { error: "Não foi possível registrar o plano. Tente de novo em instantes." };
  revalidatePath("/planos");
  return {};
}
