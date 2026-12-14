import { askAtlas, type AskEvent } from "@/lib/assistente/ask";
import { createClient } from "@/lib/supabase/server";

// Pergunta ao analista. A resposta sai em NDJSON, uma linha por evento: o
// andamento das consultas, o texto aos poucos e, no fim, a mensagem já gravada.
// Uma pergunta pode ter várias chamadas ao modelo (consultas e resposta).
export const maxDuration = 120;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return Response.json({ error: "Sua sessão terminou. Entre de novo para continuar." }, { status: 401 });

  let body: { question?: unknown; threadId?: unknown } | null = null;
  try {
    body = await request.json();
  } catch {
    // Corpo ilegível cai na mesma resposta de pergunta vazia.
  }
  const question = typeof body?.question === "string" ? body.question : "";
  const threadId = typeof body?.threadId === "string" && UUID.test(body.threadId) ? body.threadId : null;

  const prepared = await askAtlas(supabase, userId, threadId, question);
  if (!prepared.ok) return Response.json({ error: prepared.error, usage: prepared.usage }, { status: prepared.status });

  // Quem fecha a aba ou aperta Parar cancela a chamada ao modelo: token que
  // ninguém vai ler não é gasto.
  const abort = new AbortController();
  request.signal.addEventListener("abort", () => abort.abort(), { once: true });
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const emit = (event: AskEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // O navegador já fechou a conexão.
        }
      };
      void prepared.run(emit, abort.signal).finally(() => {
        try {
          controller.close();
        } catch {
          // Já estava fechado pelo cancelamento.
        }
      });
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
