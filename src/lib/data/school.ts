import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { getCurrentUser } from "@/lib/auth";
import type { PlanIntent, Profile } from "@/lib/escola/account";
import { suggestActions, type Action } from "@/lib/escola/acoes";
import { suggestTools, type SuggestedTool } from "@/lib/escola/ferramentas";
import { placeReading, type PlaceReading } from "@/lib/escola/lugar";
import { marketingPlan, type MarketingPlan } from "@/lib/escola/marketing";
import { emptyMemory, normalizeMemory, type UserMemory } from "@/lib/escola/memory";
import { PROFILE_COLUMNS, toProfile, type ProfileRow } from "@/lib/escola/profile";
import { toMessages, type ChatMessage } from "@/lib/escola/reply";
import { findMunicipio, type Municipio } from "@/lib/escola/territorio";
import { createClient } from "@/lib/supabase/server";

/** Ficha da instituição do usuário, ou null se ele ainda não preencheu. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("institution_profiles")
    .select(PROFILE_COLUMNS)
    .maybeSingle<ProfileRow>();
  if (error) throw new Error(`Não foi possível ler a ficha: ${error.message}`);
  return data ? toProfile(data) : null;
});

/** Dossiê que o assistente montou com o que o usuário contou. */
export const getMemory = cache(async (): Promise<UserMemory> => {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agent_memory")
    .select("facts, priorities, open_questions, turns")
    .maybeSingle<{ facts: unknown; priorities: unknown; open_questions: unknown; turns: number }>();
  if (error) throw new Error(`Não foi possível ler a memória: ${error.message}`);
  if (!data) return emptyMemory;
  return normalizeMemory(
    { facts: data.facts, priorities: data.priorities, openQuestions: data.open_questions },
    Number(data.turns) || 0,
  );
});

export type School = {
  profile: Profile;
  memory: UserMemory;
  municipio: Municipio | null;
  place: PlaceReading;
  actions: Action[];
  plan: MarketingPlan;
  tools: SuggestedTool[];
};

/** A leitura a partir de uma ficha e de uma memória já carregadas. Sem acesso a banco. */
export function buildSchool(profile: Profile, memory: UserMemory): School {
  const municipio = findMunicipio(profile.city, profile.state);
  const plan = marketingPlan(profile, municipio, memory);
  return {
    profile,
    memory,
    municipio,
    place: placeReading(profile),
    actions: suggestActions(profile, municipio, memory),
    plan,
    tools: suggestTools(profile, plan, memory),
  };
}

/**
 * A leitura da escola: lugar, ações, marketing e ferramentas saem todos da
 * mesma ficha e da mesma memória. Null enquanto não houver ficha.
 */
export const getSchool = cache(async (): Promise<School | null> => {
  const [profile, memory] = await Promise.all([getProfile(), getMemory()]);
  return profile ? buildSchool(profile, memory) : null;
});

/** Como getSchool, mas leva quem ainda não tem ficha para o formulário. */
export async function requireSchool(): Promise<School> {
  const school = await getSchool();
  if (!school) redirect("/instituicao");
  return school;
}

export async function getPlanIntent(): Promise<PlanIntent | null> {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_intents")
    .select("plan_code, billing_interval, status")
    .maybeSingle<{ plan_code: string; billing_interval: string; status: string }>();
  if (error) throw new Error(`Não foi possível ler o plano: ${error.message}`);
  return data ? { planCode: data.plan_code, billingInterval: data.billing_interval, status: data.status } : null;
}

export type ThreadSummary = { id: string; title: string; updatedAt: string };

/** As conversas mais recentes do usuário, para a lista lateral. */
export async function getThreads(): Promise<ThreadSummary[]> {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chat_threads")
    .select("id, title, updated_at")
    .order("updated_at", { ascending: false })
    .limit(30)
    .overrideTypes<{ id: string; title: string; updated_at: string }[], { merge: false }>();
  if (error) throw new Error(`Não foi possível ler as conversas: ${error.message}`);
  return data.map((row) => ({ id: row.id, title: row.title, updatedAt: row.updated_at }));
}

export type Thread = { id: string; title: string; messages: ChatMessage[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Uma conversa do usuário. Null se o id não existe ou é de outra pessoa (o RLS esconde). */
export async function getThread(id: string): Promise<Thread | null> {
  await getCurrentUser();
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chat_threads")
    .select("id, title, messages")
    .eq("id", id)
    .maybeSingle<{ id: string; title: string; messages: unknown }>();
  if (error) throw new Error(`Não foi possível ler a conversa: ${error.message}`);
  return data ? { id: data.id, title: data.title, messages: toMessages(data.messages) } : null;
}
