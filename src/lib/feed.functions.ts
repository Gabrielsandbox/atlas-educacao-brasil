import { createServerFn } from "@tanstack/react-start";
import type { FeedSource, FeedStory } from "@/lib/feed";

const wires = [
  { name: "Agência Brasil", url: "https://agenciabrasil.ebc.com.br/rss/educacao/feed.xml" },
  { name: "G1", url: "https://g1.globo.com/rss/g1/educacao/" },
];

const stop = new Set([
  "para", "como", "mais", "sobre", "depois", "entre", "pelo", "pela", "uma", "umas",
  "que", "com", "dos", "das", "nos", "nas", "por", "não", "nao", "seu", "sua",
]);

type Raw = FeedSource & { summary: string; publishedAt: string; image: string };

let cache: { at: number; stories: FeedStory[] } | null = null;

function decode(value: string) {
  const named: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };
  let current = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  for (let pass = 0; pass < 3; pass += 1) {
    const next = current.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, body: string) => {
      if (body[0] === "#") {
        const hex = body[1] === "x" || body[1] === "X";
        const code = Number.parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
        return Number.isFinite(code) ? String.fromCharCode(code) : all;
      }
      return named[body.toLowerCase()] ?? all;
    });
    if (next === current) break;
    current = next;
  }
  return current.trim();
}

function tag(block: string, name: string) {
  const found = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return found ? decode(found[1]) : "";
}

function strip(html: string) {
  return decode(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(value: string) {
  return new Set(
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 3 && !stop.has(word)),
  );
}

function alike(a: Set<string>, b: Set<string>) {
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  const union = a.size + b.size - shared;
  return union === 0 ? 0 : shared / union;
}

function topicsOf(text: string) {
  const hay = text.toLowerCase();
  const topics: string[] = [];
  if (/escola|alfabetiza|ensino fundamental|ensino m[eé]dio|creche/.test(hay)) topics.push("basica");
  if (/universid|faculdade|enem|sisu|reitor|mestrado|gradua/.test(hay)) topics.push("superior");
  if (/t[eé]cnico|instituto federal|pronatec|profissional/.test(hay)) topics.push("profissional");
  if (/fundeb|fies|or[cç]amento|repasse|financi/.test(hay)) topics.push("financiamento");
  return topics;
}

function parse(xml: string, sourceName: string): Raw[] {
  const rows: Raw[] = [];
  for (const match of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = match[1];
    const decoded = decode(block);
    const title = strip(tag(decoded, "title"));
    const url = tag(decoded, "link");
    if (!title || !url) continue;
    const summary = strip(tag(decoded, "description") || tag(decoded, "subtitle"))
      .replace(title, "")
      .trim()
      .slice(0, 220);
    const images = [...decoded.matchAll(/<img[^>]+src="([^"]+)"/gi)].map((match) => match[1]);
    const image = images.find((src) => !/logo|icon|\.svg/i.test(src)) ?? "";
    const parsed = Date.parse(tag(decoded, "pubDate"));
    rows.push({
      name: sourceName,
      url,
      title,
      summary,
      publishedAt: Number.isNaN(parsed) ? new Date().toISOString() : new Date(parsed).toISOString(),
      image,
    });
    if (rows.length >= 24) break;
  }
  return rows;
}

function cluster(rows: Raw[]): FeedStory[] {
  const groups: { keys: Set<string>; items: Raw[] }[] = [];
  for (const row of rows) {
    const key = tokens(row.title);
    const group = groups.find((item) => alike(item.keys, key) >= 0.42);
    if (group) {
      group.items.push(row);
      for (const word of key) group.keys.add(word);
    } else {
      groups.push({ keys: key, items: [row] });
    }
  }
  return groups
    .map((group) => {
      const items = [...group.items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
      const lead = items[0];
      const sources = items.filter((item, index, list) => list.findIndex((other) => other.url === item.url) === index);
      const text = `${lead.title} ${lead.summary}`;
      return {
        id: lead.url,
        title: lead.title,
        summary: lead.summary,
        publishedAt: lead.publishedAt,
        image: items.find((item) => item.image)?.image ?? "",
        topics: topicsOf(text),
        sources: sources.map((item) => ({ name: item.name, url: item.url, title: item.title })),
      };
    })
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export async function loadStories() {
  if (cache && Date.now() - cache.at < 10 * 60 * 1000) return cache.stories;
  const batches = await Promise.all(
    wires.map(async (wire) => {
      try {
        const response = await fetch(wire.url, {
          headers: { "user-agent": "AtlasEducacao/1.0" },
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) return [];
        return parse(await response.text(), wire.name);
      } catch {
        return [];
      }
    }),
  );
  const stories = cluster(batches.flat());
  if (stories.length > 0) cache = { at: Date.now(), stories };
  return stories;
}

export const getFeed = createServerFn({ method: "GET" }).handler(async (): Promise<FeedStory[]> => {
  return loadStories();
});
