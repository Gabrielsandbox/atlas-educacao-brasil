import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { toUsageSummary, type UsageSummary } from "@/lib/assistente/usage";
import { createClient } from "@/lib/supabase/server";

/** Quanto da franquia do assistente a conta já usou neste mês. Null se o banco não respondeu. */
export async function getUsageSummary(): Promise<UsageSummary | null> {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ai_usage_summary");
  return error ? null : toUsageSummary(data);
}
