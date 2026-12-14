import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { institutionBrief, readInstitution } from "@/lib/account.functions";
import { dossier, ownerPrompt } from "@/lib/agent.prompt";
import { getSql } from "@/lib/db";
import { loadStories } from "@/lib/feed.functions";
import { emptyMemory, memoryBrief, normalizeMemory, parseMemoryJson, type UserMemory } from "@/lib/memory";
import { actionsBrief, suggestActions } from "@/lib/acoes";
import { toolsBrief, suggestTools } from "@/lib/ferramentas";
import { marketingBrief, marketingPlan } from "@/lib/marketing";
import { placeBrief } from "@/lib/lugar";
import { localCut } from "@/lib/territorio";

type Turn = { role: "user" | "assistant"; content: string };

function cleanTurns(input: unknown): Turn[] {
  const list = Array.isArray(input) ? input : [];
  const messages = list
    .slice(-8)
    .map((item) => {
      const turn = item as { role?: unknown; content?: unknown };
      return {
        role: turn.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: String(turn.content ?? "").trim().slice(0, 4000),
      };
    })
    .filter((turn) => turn.content.length > 0);
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    throw new Error("Mensagem vazia.");
  }
  return messages;
}

async function readMemory(userId: string): Promise<UserMemory> {
  const sql = await getSql();
  const rows = await sql<{ facts: string; priorities: string; open_questions: string; turns: number }>`
    select facts, priorities, open_questions, turns from agent_memory where user_id = ${userId}`;
  const row = rows[0];
  if (!row) return emptyMemory;
  try {
    return normalizeMemory(
      {
        facts: JSON.parse(row.facts),
        priorities: JSON.parse(row.priorities),
        openQuestions: JSON.parse(row.open_questions),
      },
      Number(row.turns) || 0,
    );
  } catch {
    return emptyMemory;
  }
}

async function writeMemory(userId: string, memory: UserMemory) {
  const sql = await getSql();
  await sql`insert into agent_memory (user_id, facts, priorities, open_questions, turns, updated_at)
    values (
      ${userId},
      ${JSON.stringify(memory.facts)},
      ${JSON.stringify(memory.priorities)},
      ${JSON.stringify(memory.openQuestions)},
      ${memory.turns},
      now()
    )
    on conflict (user_id) do update set
      facts = excluded.facts,
      priorities = excluded.priorities,
      open_questions = excluded.open_questions,
      turns = excluded.turns,
      updated_at = now()`;
}

async function learn(key: string, previous: UserMemory, message: string): Promise<UserMemory> {
  const response = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    signal: AbortSignal.timeout(14000),
    body: JSON.stringify({
      model: "grok-4.20-non-reasoning",
      temperature: 0,
      max_tokens: 400,
      messages: [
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
    }),
  });
  if (!response.ok) return { ...previous, turns: previous.turns + 1 };
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const next = parseMemoryJson(payload.choices?.[0]?.message?.content ?? "", previous.turns + 1);
  return next ?? { ...previous, turns: previous.turns + 1 };
}

export const getMemory = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<UserMemory> => readMemory(context.userId));

export const askAtlas = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(cleanTurns)
  .handler(async ({ data, context }) => {
    const key = process.env.XAI_API_KEY?.trim();
    if (!key) throw new Error("O analista não está configurado neste ambiente.");

    const previous = await readMemory(context.userId);
    const latest = data[data.length - 1]?.content ?? "";
    let memory = previous;
    try {
      memory = await learn(key, previous, latest);
      await writeMemory(context.userId, memory);
    } catch {
      memory = { ...previous, turns: previous.turns + 1 };
    }

    let edition = "Edição indisponível agora.";
    let school = "Ficha ainda não preenchida.";
    let place = "Recorte local indisponível.";
    let leitura = "Sem cidade na ficha, não há leitura demográfica.";
    let actions = "Sem ficha, não há ação para a escola.";
    let ads = "Sem ficha, não há plano de anúncio.";
    let tools = "Sem ficha, não há ferramenta sugerida.";
    try {
      const sql = await getSql();
      const profile = await readInstitution(sql, context.userId);
      if (profile) {
        school = institutionBrief(profile);
        const cut = localCut(profile.city, profile.state);
        place = JSON.stringify(cut);
        leitura = placeBrief(profile);
        actions = actionsBrief(suggestActions(profile, cut.municipio, memory));
        const plan = marketingPlan(profile, cut.municipio, memory);
        ads = marketingBrief(plan);
        tools = toolsBrief(suggestTools(profile, plan, memory));
      }
    } catch {
      school = "Ficha indisponível agora.";
    }
    try {
      const stories = await loadStories();
      edition =
        stories
          .slice(0, 6)
          .map((story) => `- ${story.title} (${story.sources.map((source) => source.name).join(", ")})`)
          .join("\n") || edition;
    } catch {
      edition = "Edição indisponível agora.";
    }

    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      signal: AbortSignal.timeout(28000),
      body: JSON.stringify({
        model: "grok-4.20-non-reasoning",
        temperature: 0.3,
        max_tokens: 700,
        messages: [
          {
            role: "system",
            content: `${ownerPrompt}\n\nMemória deste usuário\n${memoryBrief(memory)}\n\nLeitura da cidade e do estado\n${leitura}\n\nAções desta leitura\n${actions}\n\nPlano de marketing desta leitura\n${ads}\n\nFerramentas desta operação\n${tools}\n\nInstituição deste usuário\n${school}\n\nRecorte local\n${place}\n\nBase do mercado\n${dossier()}\n\nEdição de notícias\n${edition}`,
          },
          ...data,
        ],
      }),
    });

    if (!response.ok) throw new Error("O analista não respondeu. Tente de novo.");
    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = payload.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("O analista não respondeu. Tente de novo.");
    return { text, memory };
  });
