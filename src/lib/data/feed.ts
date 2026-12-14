import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const TOPICS = [
  { slug: "basica", label: "Básica" },
  { slug: "superior", label: "Superior" },
  { slug: "profissional", label: "Profissional" },
  { slug: "financiamento", label: "Financiamento" },
] as const;

export type TopicSlug = (typeof TOPICS)[number]["slug"];

export function isTopic(value: string | undefined): value is TopicSlug {
  return TOPICS.some((topic) => topic.slug === value);
}

export type StorySource = { name: string; url: string };

export type Story = {
  id: number;
  title: string;
  summary: string;
  imageUrl: string | null;
  publishedAt: string;
  topics: string[];
  sources: StorySource[];
  saved: boolean;
};

type StoryRow = {
  id: number;
  title: string;
  summary: string;
  image_url: string | null;
  published_at: string;
  topics: string[];
  articles: { url: string; published_at: string; feed_sources: { name: string } }[];
  saved_stories: { story_id: number }[];
};

type StoryFilter = {
  topic?: TopicSlug;
  query?: string;
  /** Só assuntos publicados antes deste instante (paginação). */
  before?: string;
  savedOnly?: boolean;
  limit?: number;
};

export const PAGE_SIZE = 25;

function toStory(row: StoryRow): Story {
  const sources = [...row.articles]
    .sort((a, b) => a.published_at.localeCompare(b.published_at))
    .map((article) => ({ name: article.feed_sources.name, url: article.url }));
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    imageUrl: row.image_url,
    publishedAt: row.published_at,
    topics: row.topics,
    sources,
    saved: row.saved_stories.length > 0,
  };
}

/**
 * Assuntos do feed, do mais recente para o mais antigo. O RLS de saved_stories
 * devolve só os salvos do próprio usuário, então `saved` é sempre o dele.
 */
export async function getStories({ topic, query, before, savedOnly, limit = PAGE_SIZE }: StoryFilter = {}): Promise<Story[]> {
  await getCurrentUser();
  const supabase = await createClient();

  const saved = savedOnly ? "saved_stories!inner(story_id)" : "saved_stories(story_id)";
  let request = supabase
    .from("stories")
    .select(
      `id, title, summary, image_url, published_at, topics,
       articles(url, published_at, feed_sources(name)),
       ${saved}`,
    )
    .order("published_at", { ascending: false })
    .limit(limit);

  if (topic) request = request.contains("topics", [topic]);
  if (before) request = request.lt("published_at", before);
  if (query) request = request.textSearch("search", query, { type: "websearch", config: "portuguese" });

  const { data, error } = await request.overrideTypes<StoryRow[], { merge: false }>();
  if (error) throw new Error(`Não foi possível ler o feed: ${error.message}`);
  return data.map(toStory);
}

/** Quando a ingestão terminou pela última vez, ou null se nunca rodou. */
export async function getLastFeedRun(): Promise<string | null> {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("feed_runs")
    .select("finished_at")
    .not("finished_at", "is", null)
    .order("finished_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ finished_at: string }>();
  if (error) throw new Error(`Não foi possível ler o registro da ingestão: ${error.message}`);
  return data?.finished_at ?? null;
}
