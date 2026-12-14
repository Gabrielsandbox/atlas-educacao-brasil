import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { CLAUDE_EFFORT, CLAUDE_MODEL, FALLBACK, claude, usageSecret } from "@/lib/assistente/claude";
import { addSpend, noSpend, type Spend } from "@/lib/assistente/pricing";
import { TOOLS, TOOL_LABEL, runTool, type ToolContext } from "@/lib/assistente/tools";
import { limitMessage, toUsageSummary, type UsageSummary } from "@/lib/assistente/usage";
import { getStories } from "@/lib/data/feed";
import { getSchoolData } from "@/lib/data/integrations";
import { getSchoolCode } from "@/lib/data/lugar";
import { buildSchool, getMemory, getProfile, getThread } from "@/lib/data/school";
import { actionsBrief } from "@/lib/escola/acoes";
import { dossier, ownerPrompt, toolsPrompt } from "@/lib/escola/agent.prompt";
import { toolsBrief } from "@/lib/escola/ferramentas";
import { placeBrief } from "@/lib/escola/lugar";
import { marketingBrief } from "@/lib/escola/marketing";
import { memoryBrief, type UserMemory } from "@/lib/escola/memory";
import { institutionBrief } from "@/lib/escola/profile";
import { splitReply, type ChatMessage } from "@/lib/escola/reply";
import { localCut } from "@/lib/escola/territorio";
import { DATA_RULES, dataBrief, hasData } from "@/lib/integracoes/summary";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Quantas mensagens anteriores vão para o modelo. */
const HISTORY = 8;
const MAX_MESSAGES = 60;
/** Chamadas ao modelo por pergunta: as rodadas de consulta mais a resposta. */
const MAX_STEPS = 6;
/** Teto de saída por chamada, com o raciocínio incluído. A resposta em si tem até cinco parágrafos. */
const MAX_TOKENS = 8000;
/** Dólares reservados ao abrir a pergunta. O fechamento troca pelo custo real. */
const RESERVE = 0.1;
/** Passou disso, a pergunta não ganha outra rodada de consulta. */
const QUESTION_CEILING = 0.5;

/** O que a rota envia ao navegador, uma linha de JSON por evento. */
export type AskEvent =
  | { type: "status"; label: string }
  | { type: "delta"; text: string }
  /** O texto parcial era só o anúncio de uma consulta: o navegador descarta. */
  | { type: "reset" }
  | { type: "done"; threadId: string; message: ChatMessage; memory: UserMemory; usage: UsageSummary | null }
  | { type: "error"; message: string; usage: UsageSummary | null };

export type Prepared =
  | { ok: false; status: number; error: string; usage: UsageSummary | null }
  | { ok: true; run: (emit: (event: AskEvent) => void, signal: AbortSignal) => Promise<void> };

const NOT_CONFIGURED = "O analista não está configurado neste ambiente.";
const NO_ANSWER = "O analista não respondeu. Tente de novo.";

const TODAY = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

function describeFailure(error: unknown): string {
  // Só a classe e o status vão para o log: a mensagem do erro pode trazer trecho da conversa.
  if (error instanceof Anthropic.APIError) console.error("assistente: erro da API", error.constructor.name, error.status);
  else console.error("assistente: falha", error instanceof Error ? error.name : typeof error);

  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return NOT_CONFIGURED;
  if (error instanceof Anthropic.RateLimitError) return "O analista está com muita procura agora. Tente de novo em um minuto.";
  if (error instanceof Anthropic.APIConnectionError) return "O analista demorou demais para responder. Tente de novo.";
  return NO_ANSWER;
}

/**
 * Prepara uma pergunta ao analista: confere a chave, o limite de gasto e a
 * conversa, e monta o contexto a partir da ficha, da leitura da escola, da base
 * de mercado e das notícias. Tudo que depende da requisição acontece aqui;
 * `run` só usa o que já foi lido, porque roda depois que a resposta começou.
 */
export async function askAtlas(supabase: Supabase, userId: string, threadId: string | null, question: string): Promise<Prepared> {
  const refuse = (status: number, error: string, usage: UsageSummary | null = null): Prepared => ({ ok: false, status, error, usage });

  const content = question.trim().slice(0, 4000);
  if (!content) return refuse(400, "Escreva a pergunta.");

  const api = claude();
  const secret = usageSecret();
  if (!api || !secret) return refuse(503, NOT_CONFIGURED);
  // Constantes já conferidas, para o `run` abaixo não perder o tipo.
  const client: Anthropic = api;

  const thread = threadId ? await getThread(threadId) : null;
  if (threadId && !thread) return refuse(404, "Esta conversa não existe mais. Comece uma nova.");

  // Abre a pergunta no controle de gasto antes de qualquer chamada ao modelo.
  const begin = await supabase.rpc("ai_usage_begin", {
    p_secret: secret,
    p_thread: thread?.id ?? null,
    p_model: CLAUDE_MODEL,
    p_reserve: RESERVE,
  });
  const opened = begin.data as { ok?: boolean; id?: number; error?: string; uso?: unknown } | null;
  if (begin.error || !opened?.ok || typeof opened.id !== "number") {
    const usage = toUsageSummary(opened?.uso);
    const limit = usage ? limitMessage(usage) : null;
    if (limit) return refuse(429, limit, usage);
    console.error("assistente: controle de gasto recusou", begin.error?.code ?? opened?.error ?? "sem resposta");
    return refuse(503, NOT_CONFIGURED);
  }
  const usageId = opened.id;

  const previous = await getMemory();
  const context: ToolContext = { supabase, memory: { ...previous, turns: previous.turns + 1 }, dirty: false };

  let school = "Ficha ainda não preenchida.";
  let place = "Recorte local indisponível.";
  let leitura = "Sem cidade na ficha, não há leitura demográfica.";
  let actions = "Sem ficha, não há ação para a escola.";
  let ads = "Sem ficha, não há plano de anúncio.";
  let tools = "Sem ficha, não há ferramenta sugerida.";
  try {
    const profile = await getProfile();
    if (profile) {
      const reading = buildSchool(profile, previous);
      school = institutionBrief(profile);
      // Com a escola ligada ao censo, o modelo pode pedir quem está no raio dela.
      const codigo = await getSchoolCode().catch(() => null);
      if (codigo) school += `\nEscola no Censo Escolar: código INEP ${codigo}. Use-o em consultar_escolas (perto_de) para ver quem está perto.`;
      place = JSON.stringify(localCut(profile.city, profile.state));
      leitura = placeBrief(profile);
      actions = actionsBrief(reading.actions);
      ads = marketingBrief(reading.plan);
      tools = toolsBrief(reading.tools);
    }
  } catch {
    school = "Ficha indisponível agora.";
  }

  // Dados que os sistemas da instituição enviaram: o resumo entra no contexto,
  // os cortes mais finos o modelo pede por consulta.
  let systemData = "Nenhum sistema da instituição enviou dados ainda. Não chame consultar_dados_escola.";
  try {
    const data = await getSchoolData();
    if (hasData(data)) systemData = `${DATA_RULES}\n\nDados recebidos\n${dataBrief(data)}`;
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

  // Três blocos, do mais estável ao mais volátil. Os dois primeiros têm marca
  // de cache: o primeiro é igual para todas as contas, o segundo muda só
  // quando a ficha muda. O terceiro muda a cada pergunta e fica sem marca.
  const system: Anthropic.Beta.BetaTextBlockParam[] = [
    {
      type: "text",
      text: `${ownerPrompt}\n\n${toolsPrompt}\n\nBase do mercado\n${dossier()}`,
      cache_control: { type: "ephemeral" },
    },
    {
      type: "text",
      text: `Instituição deste usuário\n${school}\n\nLeitura da cidade e do estado\n${leitura}\n\nAções desta leitura\n${actions}\n\nPlano de marketing desta leitura\n${ads}\n\nFerramentas desta operação\n${tools}\n\nRecorte local\n${place}`,
      cache_control: { type: "ephemeral" },
    },
    {
      type: "text",
      text: `Hoje é ${TODAY.format(new Date())}.\n\nMemória deste usuário\n${memoryBrief(previous)}\n\n${systemData}\n\nEdição de notícias\n${edition}`,
    },
  ];

  const userMessage: ChatMessage = { role: "user", content, sources: [], follow: [] };
  const history = [...(thread?.messages ?? []), userMessage];
  // A API exige que a primeira mensagem seja do usuário.
  const recent = history.slice(-HISTORY);
  while (recent[0]?.role === "assistant") recent.shift();
  const messages: Anthropic.Beta.BetaMessageParam[] = recent.map((message) => ({ role: message.role, content: message.content }));

  async function run(emit: (event: AskEvent) => void, signal: AbortSignal) {
    let spend: Spend = noSpend;
    let served = CLAUDE_MODEL;
    let outcome: "ok" | "erro" | "recusa" = "erro";
    let answer: string | null = null;
    let failure: string | null = null;
    /** A chamada em andamento, para cobrar a entrada se ela for interrompida. */
    let live: ReturnType<typeof client.beta.messages.stream> | null = null;

    try {
      let retries = 0;
      for (let step = 1; step <= MAX_STEPS && !answer && !failure; step++) {
        const stream = client.beta.messages.stream(
          {
            model: CLAUDE_MODEL,
            max_tokens: MAX_TOKENS,
            system,
            tools: TOOLS,
            messages,
            thinking: { type: "adaptive" },
            output_config: { effort: CLAUDE_EFFORT },
            // Guarda em cache o que já foi enviado nesta pergunta: cada rodada
            // de consulta relê o prefixo pelo preço de leitura.
            cache_control: { type: "ephemeral" },
            ...FALLBACK,
          },
          { signal },
        );
        live = stream;

        let streamed = false;
        stream.on("text", (delta) => {
          streamed = true;
          emit({ type: "delta", text: delta });
        });

        let message: Anthropic.Beta.BetaMessage;
        try {
          message = await stream.finalMessage();
          retries = 0;
        } catch (error) {
          // Entrada de consulta ilegível ou conexão caída no meio: refaz a
          // rodada, até duas vezes seguidas. Erro da API e cancelamento sobem.
          if (error instanceof Anthropic.APIError || signal.aborted || retries++ >= 2) throw error;
          if (streamed) emit({ type: "reset" });
          step--;
          continue;
        }
        live = null;
        spend = addSpend(spend, message.model, message.usage);
        served = message.model;

        if (message.stop_reason === "refusal") {
          outcome = "recusa";
          failure = "O analista não pôde responder a esta pergunta. Reescreva com outras palavras.";
          break;
        }

        const calls = message.content.filter((block): block is Anthropic.Beta.BetaToolUseBlock => block.type === "tool_use");
        if (calls.length === 0) {
          answer = message.content
            .filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === "text")
            .map((block) => block.text)
            .join("")
            .trim();
          if (!answer) failure = NO_ANSWER;
          break;
        }

        // Uma consulta cortada pelo teto de saída pode parecer válida: não roda.
        if (message.stop_reason === "max_tokens" || step === MAX_STEPS) {
          failure = "A pergunta pediu consultas demais. Tente uma pergunta mais direta.";
          break;
        }

        if (streamed) emit({ type: "reset" });
        emit({ type: "status", label: [...new Set(calls.map((call) => TOOL_LABEL[call.name] ?? "Consultando"))].join(" · ") });

        messages.push({ role: "assistant", content: message.content });
        const results = await Promise.all(
          calls.map(async (call): Promise<Anthropic.Beta.BetaToolResultBlockParam> => {
            const result = await runTool(call.name, call.input, context);
            return { type: "tool_result", tool_use_id: call.id, content: result.content, ...(result.isError ? { is_error: true } : {}) };
          }),
        );
        const closing = step === MAX_STEPS - 1 || spend.cost >= QUESTION_CEILING;
        messages.push({
          role: "user",
          content: closing
            ? [...results, { type: "text", text: "Limite de consultas desta pergunta atingido. Responda agora com o que já tem." }]
            : results,
        });
      }
      if (!answer && !failure) failure = NO_ANSWER;
      if (answer) outcome = "ok";
    } catch (error) {
      // Chamada interrompida: a entrada já foi cobrada pela API, a saída parcial não dá para saber.
      const partial = live?.currentMessage;
      if (partial) spend = addSpend(spend, partial.model, { ...partial.usage, output_tokens: 0 });
      failure = signal.aborted ? "Resposta interrompida." : describeFailure(error);
    }

    // Fecha a pergunta com os tokens reais. Se falhar, a reserva continua valendo.
    let usage: UsageSummary | null = null;
    try {
      const finish = await supabase.rpc("ai_usage_finish", {
        p_secret: secret,
        p_id: usageId,
        p_status: outcome,
        p_model: served,
        p_requests: spend.requests,
        p_input: spend.input,
        p_output: spend.output,
        p_cache_read: spend.cacheRead,
        p_cache_write: spend.cacheWrite,
        p_cost: Number(spend.cost.toFixed(6)),
      });
      usage = toUsageSummary((finish.data as { uso?: unknown } | null)?.uso);
      if (finish.error) console.error("assistente: não fechou o uso", finish.error.code);
    } catch {
      console.error("assistente: não fechou o uso");
    }

    if (!answer) {
      emit({ type: "error", message: failure ?? NO_ANSWER, usage });
      return;
    }

    const memory = context.memory;
    await supabase.from("agent_memory").upsert(
      {
        user_id: userId,
        facts: memory.facts,
        priorities: memory.priorities,
        open_questions: memory.openQuestions,
        turns: memory.turns,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

    const message: ChatMessage = { role: "assistant", ...splitReply(answer) };
    const saved = [...history, message].slice(-MAX_MESSAGES);
    const now = new Date().toISOString();
    const NOT_SAVED = "A resposta veio, mas a conversa não foi salva. Tente de novo.";

    let id = thread?.id ?? null;
    if (id) {
      const { error } = await supabase.from("chat_threads").update({ messages: saved, updated_at: now }).eq("id", id);
      if (error) return emit({ type: "error", message: NOT_SAVED, usage });
    } else {
      const { data, error } = await supabase
        .from("chat_threads")
        .insert({ user_id: userId, title: content.slice(0, 52), messages: saved })
        .select("id")
        .single<{ id: string }>();
      if (error) return emit({ type: "error", message: NOT_SAVED, usage });
      id = data.id;
    }

    emit({ type: "done", threadId: id, message, memory, usage });
  }

  return { ok: true, run };
}
