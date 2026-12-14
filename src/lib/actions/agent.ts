"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { getStories } from "@/lib/data/feed";
import { getSchoolData } from "@/lib/data/integrations";
import { buildSchool, getMemory, getProfile, getThread } from "@/lib/data/school";
import { actionsBrief } from "@/lib/escola/acoes";
import { dossier, ownerPrompt } from "@/lib/escola/agent.prompt";
import { toolsBrief } from "@/lib/escola/ferramentas";
import { placeBrief } from "@/lib/escola/lugar";
import { marketingBrief } from "@/lib/escola/marketing";
import { memoryBrief, parseMemoryJson, type UserMemory } from "@/lib/escola/memory";
import { institutionBrief } from "@/lib/escola/profile";
import { splitReply, type ChatMessage } from "@/lib/escola/reply";
import { DATA_RULES, dataBrief, hasData } from "@/lib/integracoes/summary";
import { localCut } from "@/lib/escola/territorio";
import { complete, xaiKey, type Turn } from "@/lib/escola/xai";
import { createClient } from "@/lib/supabase/server";

/** Quantas mensagens anteriores vão para o modelo. */
const HISTORY = 8;
const MAX_MESSAGES = 60;

export type AskResult =
  | { ok: true; threadId: string; message: ChatMessage; memory: UserMemory }
  | { ok: false; error: string };

/** Atualiza o dossiê com o que a pessoa acabou de contar sobre a própria escola. */
async function learn(key: string, previous: UserMemory, message: string): Promise<UserMemory> {
  const kept = { ...previous, turns: previous.turns + 1 };
  const text = await complete(
    key,
    [
      {
        role: "system",
        content: `Atualize o dossiê de quem dirige uma escola. Responda apenas JSON, sem texto antes: {"facts":[],"priorities":[],"openQuestions":[]}
- facts: só número ou condição que a pessoa afirmou sobre a própria escola. Máximo 8. Uma frase curta.
- priorities: só o tema que a frase dela já contém. Máximo 4. Não invente análise, custo ou demanda.
- openQuestions: só a decisão que ela deixou aberta. Máximo 3. Não escreva pergunta que você faria.
- Não grave censo, IDEB, FUNDEB ou notícia.
- Se ela corrigir um fato, substitua. Se não houver nada novo, devolva o dossiê atual.
Exemplo de mensagem: "Tenho 420 alunos, cobro R$ 980, ocupação 78%, pensando em abrir o integral."
Exemplo de resposta: {"facts":["420 alunos no fundamental","Mensalidade de R$ 980","Ocupação de 78%"],"priorities":["Abrir tempo integral"],"openQuestions":["Se abre o integral"]}
Dossiê atual:
${JSON.stringify({ facts: previous.facts, priorities: previous.priorities, openQuestions: previous.openQuestions })}`,
      },
      { role: "user", content: message },
    ],
    { temperature: 0, maxTokens: 400, timeoutMs: 14_000 },
  );
  return (text && parseMemoryJson(text, kept.turns)) || kept;
}

/**
 * Pergunta ao analista. Monta o contexto a partir da ficha, da leitura da
 * escola, da base de mercado e das notícias, e grava a conversa e a memória.
 */
export async function askAtlas(threadId: string | null, question: string): Promise<AskResult> {
  const user = await getCurrentUser();
  const content = question.trim().slice(0, 4000);
  if (!content) return { ok: false, error: "Escreva a pergunta." };

  const key = xaiKey();
  if (!key) return { ok: false, error: "O analista não está configurado neste ambiente." };

  const thread = threadId ? await getThread(threadId) : null;
  if (threadId && !thread) return { ok: false, error: "Esta conversa não existe mais. Comece uma nova." };

  const userMessage: ChatMessage = { role: "user", content, sources: [], follow: [] };
  const history = [...(thread?.messages ?? []), userMessage];

  const supabase = await createClient();
  const previous = await getMemory();
  let memory: UserMemory;
  try {
    memory = await learn(key, previous, content);
  } catch {
    memory = { ...previous, turns: previous.turns + 1 };
  }
  await supabase.from("agent_memory").upsert(
    {
      user_id: user.id,
      facts: memory.facts,
      priorities: memory.priorities,
      open_questions: memory.openQuestions,
      turns: memory.turns,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  let school = "Ficha ainda não preenchida.";
  let place = "Recorte local indisponível.";
  let leitura = "Sem cidade na ficha, não há leitura demográfica.";
  let actions = "Sem ficha, não há ação para a escola.";
  let ads = "Sem ficha, não há plano de anúncio.";
  let tools = "Sem ficha, não há ferramenta sugerida.";
  try {
    const profile = await getProfile();
    if (profile) {
      const reading = buildSchool(profile, memory);
      school = institutionBrief(profile);
      place = JSON.stringify(localCut(profile.city, profile.state));
      leitura = placeBrief(profile);
      actions = actionsBrief(reading.actions);
      ads = marketingBrief(reading.plan);
      tools = toolsBrief(reading.tools);
    }
  } catch {
    school = "Ficha indisponível agora.";
  }

  // Dados que os sistemas da instituição enviaram: só agregados, sem identificação.
  let systemData = "";
  try {
    const data = await getSchoolData();
    if (hasData(data)) systemData = `\n\n${DATA_RULES}\n\nDados recebidos\n${dataBrief(data)}`;
  } catch {
    // Sem os dados integrados, o analista segue com a ficha e o censo.
  }

  let edition = "Edição indisponível agora.";
  try {
    const stories = await getStories({ limit: 6 });
    edition =
      stories
        .map((story) => `- ${story.title} (${[...new Set(story.sources.map((source) => source.name))].join(", ")})`)
        .join("\n") || edition;
  } catch {
    // Sem notícias, o analista responde só com a base.
  }

  const system = `${ownerPrompt}\n\nMemória deste usuário\n${memoryBrief(memory)}\n\nLeitura da cidade e do estado\n${leitura}\n\nAções desta leitura\n${actions}\n\nPlano de marketing desta leitura\n${ads}\n\nFerramentas desta operação\n${tools}\n\nInstituição deste usuário\n${school}${systemData}\n\nRecorte local\n${place}\n\nBase do mercado\n${dossier()}\n\nEdição de notícias\n${edition}`;
  const turns: Turn[] = history.slice(-HISTORY).map((message) => ({ role: message.role, content: message.content }));

  let text: string | null;
  try {
    text = await complete(key, [{ role: "system", content: system }, ...turns], {
      temperature: 0.3,
      maxTokens: 700,
      timeoutMs: 28_000,
    });
  } catch {
    text = null;
  }
  if (!text) return { ok: false, error: "O analista não respondeu. Tente de novo." };

  const message: ChatMessage = { role: "assistant", ...splitReply(text) };
  const messages = [...history, message].slice(-MAX_MESSAGES);
  const now = new Date().toISOString();

  let id = thread?.id ?? null;
  if (id) {
    const { error } = await supabase.from("chat_threads").update({ messages, updated_at: now }).eq("id", id);
    if (error) return { ok: false, error: "A resposta veio, mas a conversa não foi salva. Tente de novo." };
  } else {
    const { data, error } = await supabase
      .from("chat_threads")
      .insert({ user_id: user.id, title: content.slice(0, 52), messages })
      .select("id")
      .single<{ id: string }>();
    if (error) return { ok: false, error: "A resposta veio, mas a conversa não foi salva. Tente de novo." };
    id = data.id;
  }

  // A lista de conversas e o dossiê ficam na barra lateral, em todas as páginas.
  revalidatePath("/", "layout");
  return { ok: true, threadId: id, message, memory };
}

/** Apaga uma conversa do usuário. */
export async function deleteThread(threadId: string): Promise<{ error?: string }> {
  await getCurrentUser();
  const supabase = await createClient();
  const { error } = await supabase.from("chat_threads").delete().eq("id", threadId);
  if (error) return { error: "Não foi possível apagar a conversa." };
  revalidatePath("/", "layout");
  return {};
}
