// Lógica pura da ingestão do feed: ler RSS, limpar o texto e agrupar matérias
// de fontes diferentes sobre o mesmo fato. Sem APIs do Deno nem do Node, para
// rodar na Edge Function e nos testes (vitest) sem adaptação.

export type ParsedItem = {
  title: string;
  url: string;
  summary: string;
  imageUrl: string | null;
  publishedAt: string | null;
};

export type IncomingArticle = ParsedItem & { sourceId: number; publishedAt: string };

export type KnownStory = { id: number; tokens: string[] };

export type StoryDraft = {
  title: string;
  summary: string;
  imageUrl: string | null;
  publishedAt: string;
  topics: string[];
  tokens: string[];
};

export type Assignment =
  | { kind: "existing"; storyId: number; tokens: string[]; articles: IncomingArticle[] }
  | { kind: "new"; draft: StoryDraft; articles: IncomingArticle[] };

/** Duas manchetes viram o mesmo assunto a partir desta sobreposição de palavras. */
export const SIMILARITY_THRESHOLD = 0.42;
export const SUMMARY_LIMIT = 240;

const STOPWORDS = new Set([
  "para", "como", "mais", "sobre", "depois", "entre", "pelo", "pela", "uma",
  "que", "com", "dos", "das", "nos", "nas", "por", "nao", "não", "seu", "sua",
]);

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  aacute: "á", agrave: "à", acirc: "â", atilde: "ã", eacute: "é", ecirc: "ê",
  iacute: "í", oacute: "ó", ocirc: "ô", otilde: "õ", uacute: "ú", ccedil: "ç",
  Aacute: "Á", Agrave: "À", Acirc: "Â", Atilde: "Ã", Eacute: "É", Ecirc: "Ê",
  Iacute: "Í", Oacute: "Ó", Ocirc: "Ô", Otilde: "Õ", Uacute: "Ú", Ccedil: "Ç",
  ordf: "ª", ordm: "º", ndash: "–", mdash: "—", hellip: "…",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
    }
    return ENTITIES[code] ?? match;
  });
}

/**
 * Conteúdo de uma tag: os trechos em CDATA entram como estão e o resto tem as
 * entidades decodificadas. O G1 mistura os dois na mesma <description>.
 */
function unwrap(raw: string): string {
  let text = "";
  let last = 0;
  for (const match of raw.matchAll(/<!\[CDATA\[([\s\S]*?)\]\]>/g)) {
    text += decodeEntities(raw.slice(last, match.index)) + match[1];
    last = match.index + match[0].length;
  }
  return text + decodeEntities(raw.slice(last));
}

function tag(block: string, name: string): string | null {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return match ? unwrap(match[1]).trim() : null;
}

function attribute(block: string, name: string, attr: string): string | null {
  const match = block.match(new RegExp(`<${name}\\s[^>]*?${attr}="([^"]+)"`, "i"));
  return match ? decodeEntities(match[1]) : null;
}

const BLOCK_TAG = /<\/?(?:p|div|br|li|ul|ol|h[1-6]|tr|td|blockquote|figure|figcaption)\b[^>]*>/gi;

/** Texto sem marcação. Tags de bloco viram espaço; as de linha somem, para não sobrar " ," no meio da frase. */
export function stripHtml(html: string): string {
  return decodeEntities(html.replace(BLOCK_TAG, " ").replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

/** Corta no limite sem partir palavra e marca o corte com reticências. */
export function truncate(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.\-–—]+$/, "")}…`;
}

/** Primeira imagem de conteúdo: pula logotipos, ícones e pixels de rastreamento (1×1). */
function firstImage(html: string): string | null {
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const tagText = match[0];
    const src = tagText.match(/\ssrc="([^"]+)"/i)?.[1];
    if (!src || /logo|icon|\.svg/i.test(src)) continue;
    if (/(?:width|height)\s*[:=]\s*["']?1(?:px)?\b/i.test(tagText)) continue;
    return src;
  }
  return null;
}

function httpUrl(value: string | null): string | null {
  return value && /^https?:\/\//.test(value.trim()) ? value.trim() : null;
}

function toIso(value: string | null): string | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

/** Lê os <item> de um RSS 2.0. Itens sem título ou link são descartados. */
export function parseFeed(xml: string, limit = 24): ParsedItem[] {
  const items: ParsedItem[] = [];
  for (const match of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)) {
    const block = match[1];
    const title = stripHtml(tag(block, "title") ?? "");
    const url = (tag(block, "link") ?? "").trim();
    if (!title || !/^https?:\/\//.test(url)) continue;

    const description = tag(block, "description") ?? "";
    // O G1 traz a linha fina em <atom:subtitle>; na <description> vem a legenda da foto antes do texto.
    let summary = stripHtml(tag(block, "atom:subtitle") ?? description);
    if (summary.startsWith(title)) summary = summary.slice(title.length).replace(/^[\s\-—]+/, "");

    items.push({
      title,
      url,
      summary: truncate(summary, SUMMARY_LIMIT),
      imageUrl:
        httpUrl(attribute(block, "media:content", "url")) ??
        httpUrl(attribute(block, "enclosure", "url")) ??
        // A Agência Brasil publica a foto principal nesta tag própria.
        httpUrl(tag(block, "imagem-destaque")) ??
        firstImage(description),
      publishedAt: toIso(tag(block, "pubDate")),
    });
    if (items.length >= limit) break;
  }
  return items;
}

export function tokenize(title: string): string[] {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9áàâãéêíóôõúç\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOPWORDS.has(word));
  return [...new Set(words)];
}

/** Índice de Jaccard entre dois conjuntos de palavras. */
export function similarity(left: string[], right: string[]): number {
  if (left.length === 0 || right.length === 0) return 0;
  const other = new Set(right);
  const shared = left.filter((word) => other.has(word)).length;
  return shared / (left.length + right.length - shared);
}

const TOPIC_RULES: [string, RegExp][] = [
  ["basica", /escola|alfabetiza|fundamental|médio|medio|creche/],
  ["superior", /universid|faculdade|enem|sisu|reitor|gradua/],
  ["profissional", /técnico|tecnico|instituto federal|pronatec|profissional/],
  ["financiamento", /fundeb|fies|orçamento|orcamento|repasse|financi/],
];

export function detectTopics(text: string): string[] {
  const haystack = text.toLowerCase();
  return TOPIC_RULES.filter(([, pattern]) => pattern.test(haystack)).map(([topic]) => topic);
}

/**
 * Decide a que assunto cada matéria nova pertence: a um assunto recente já
 * gravado, a um assunto criado nesta mesma rodada ou a um assunto novo.
 */
export function assignStories(articles: IncomingArticle[], recent: KnownStory[]): Assignment[] {
  const assignments: Assignment[] = recent.map((story) => ({
    kind: "existing" as const,
    storyId: story.id,
    tokens: [...story.tokens],
    articles: [],
  }));

  for (const article of articles) {
    const tokens = tokenize(article.title);
    const match = assignments.find((candidate) => {
      const known = candidate.kind === "existing" ? candidate.tokens : candidate.draft.tokens;
      return similarity(known, tokens) >= SIMILARITY_THRESHOLD;
    });

    if (!match) {
      assignments.push({
        kind: "new",
        draft: {
          title: article.title,
          summary: article.summary,
          imageUrl: article.imageUrl,
          publishedAt: article.publishedAt,
          topics: detectTopics(`${article.title} ${article.summary}`),
          tokens,
        },
        articles: [article],
      });
      continue;
    }

    match.articles.push(article);
    if (match.kind === "existing") {
      match.tokens = [...new Set([...match.tokens, ...tokens])];
    } else {
      match.draft.tokens = [...new Set([...match.draft.tokens, ...tokens])];
      match.draft.imageUrl ??= article.imageUrl;
    }
  }

  return assignments.filter((assignment) => assignment.articles.length > 0);
}
