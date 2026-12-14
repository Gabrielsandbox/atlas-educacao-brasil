// Edge Function ingest-feed: lê os feeds RSS ativos, grava as matérias novas e
// as agrupa em assuntos. Chamada pelo pg_cron (ver supabase/setup/schedule_ingest.sql)
// com o cabeçalho x-ingest-secret. Deploy com verify_jwt desligado: a
// autenticação é o segredo, conferido no banco por verify_ingest_secret().

import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { assignStories, parseFeed, type IncomingArticle } from "./feed.ts";

/** Janela em que uma matéria nova ainda pode entrar num assunto já gravado. */
const CLUSTER_WINDOW_HOURS = 72;
const FETCH_TIMEOUT_MS = 12_000;

function secretKey(): string {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) return JSON.parse(keys).default;
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ error: "Use POST." }, 405);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), {
    auth: { persistSession: false },
  });

  const { data: authorized, error: secretError } = await supabase.rpc("verify_ingest_secret", {
    candidate: request.headers.get("x-ingest-secret") ?? "",
  });
  if (secretError) return json({ error: secretError.message }, 500);
  if (!authorized) return json({ error: "Segredo inválido." }, 401);

  const { data: run, error: runError } = await supabase.from("feed_runs").insert({}).select("id").single();
  if (runError) return json({ error: runError.message }, 500);

  const { data: sources, error: sourcesError } = await supabase
    .from("feed_sources")
    .select("id, name, feed_url")
    .eq("active", true);
  if (sourcesError) return json({ error: sourcesError.message }, 500);

  // 1. Busca e lê cada feed. Uma fonte fora do ar não derruba as outras.
  const fetched: IncomingArticle[] = [];
  const failedSources: string[] = [];
  const now = new Date().toISOString();
  await Promise.all(
    sources.map(async (source) => {
      try {
        const response = await fetch(source.feed_url, {
          headers: { "User-Agent": "AtlasEducacao/1.0" },
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        for (const item of parseFeed(await response.text())) {
          fetched.push({ ...item, sourceId: source.id, publishedAt: item.publishedAt ?? now });
        }
      } catch (error) {
        console.error(`Fonte ${source.name} falhou:`, error);
        failedSources.push(source.name);
      }
    }),
  );

  // 2. Descarta o que já está gravado (a URL é única).
  const urls = [...new Set(fetched.map((article) => article.url))];
  const known = new Set<string>();
  if (urls.length > 0) {
    const { data: existing, error } = await supabase.from("articles").select("url").in("url", urls);
    if (error) return json({ error: error.message }, 500);
    existing.forEach((row) => known.add(row.url));
  }
  const seen = new Set<string>();
  const fresh = fetched
    .filter((article) => !known.has(article.url) && !seen.has(article.url) && seen.add(article.url))
    .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));

  // 3. Agrupa com os assuntos recentes e grava.
  let inserted = 0;
  if (fresh.length > 0) {
    const since = new Date(Date.now() - CLUSTER_WINDOW_HOURS * 3_600_000).toISOString();
    const { data: recent, error } = await supabase
      .from("stories")
      .select("id, tokens")
      .gte("published_at", since)
      .order("published_at", { ascending: false });
    if (error) return json({ error: error.message }, 500);

    for (const assignment of assignStories(fresh, recent)) {
      let storyId: number;
      if (assignment.kind === "existing") {
        storyId = assignment.storyId;
        const { error: updateError } = await supabase
          .from("stories")
          .update({ tokens: assignment.tokens })
          .eq("id", storyId);
        if (updateError) return json({ error: updateError.message }, 500);
      } else {
        const { draft } = assignment;
        const { data: story, error: insertError } = await supabase
          .from("stories")
          .insert({
            title: draft.title,
            summary: draft.summary,
            image_url: draft.imageUrl,
            published_at: draft.publishedAt,
            topics: draft.topics,
            tokens: draft.tokens,
          })
          .select("id")
          .single();
        if (insertError) return json({ error: insertError.message }, 500);
        storyId = story.id;
      }

      const { error: articlesError, count } = await supabase.from("articles").upsert(
        assignment.articles.map((article) => ({
          story_id: storyId,
          source_id: article.sourceId,
          url: article.url,
          title: article.title,
          summary: article.summary,
          image_url: article.imageUrl,
          published_at: article.publishedAt,
        })),
        { onConflict: "url", ignoreDuplicates: true, count: "exact" },
      );
      if (articlesError) return json({ error: articlesError.message }, 500);
      inserted += count ?? assignment.articles.length;
    }
  }

  await supabase
    .from("feed_runs")
    .update({
      finished_at: new Date().toISOString(),
      fetched: fetched.length,
      inserted,
      failed_sources: failedSources,
    })
    .eq("id", run.id);

  return json({ fetched: fetched.length, inserted, failedSources });
});
