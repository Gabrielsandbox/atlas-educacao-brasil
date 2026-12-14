import { useEffect, useMemo, useState } from "react";
import { Briefing } from "@/components/feed/briefing";
import { feedTopics, type FeedStory, type FeedTopicId } from "@/lib/feed";
import { getFeed } from "@/lib/feed.functions";

function when(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}

export function FeedView() {
  const [stories, setStories] = useState<FeedStory[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [topic, setTopic] = useState<FeedTopicId>("tudo");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    getFeed()
      .then((rows) => {
        if (!live) return;
        setStories(rows);
        setOpenId(rows[0]?.id ?? null);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (stories ?? []).filter((story) => {
      if (topic !== "tudo" && !story.topics.includes(topic)) return false;
      if (!q) return true;
      const hay = `${story.title} ${story.summary} ${story.sources.map((source) => source.name).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [stories, topic, query]);

  const [lead, ...rest] = visible;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs text-faint">Atlas / Feed</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">O que mudou no mercado</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Edição puxada agora da Agência Brasil e do G1 Educação. Cada card abre as matérias, não um resumo sem dono.
          </p>
        </div>
        <label className="block w-full text-sm md:w-72">
          <span className="sr-only">Buscar na edição</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar na edição"
            className="min-h-11 w-full rounded-full border border-line bg-surface px-4 outline-none focus:border-accent"
          />
        </label>
      </div>

      <div className="mt-5 flex gap-1 overflow-x-auto" role="group" aria-label="Recorte">
        {feedTopics.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={topic === item.id}
            onClick={() => setTopic(item.id)}
            className={
              "min-h-11 shrink-0 rounded-full px-3 text-sm " +
              (topic === item.id ? "bg-fg text-bg" : "text-muted hover:text-fg")
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      {stories ? <Briefing stories={stories} /> : null}

      {failed ? (
        <p className="mt-10 text-sm text-negative">As fontes não responderam agora. Tente de novo em alguns minutos.</p>
      ) : stories === null ? (
        <div className="mt-8 h-80 animate-pulse rounded-xl bg-raised" />
      ) : visible.length === 0 ? (
        <p className="mt-10 text-sm text-muted">Nada com esse termo na edição de hoje.</p>
      ) : (
        <div className="enter-fade mt-8">
          {lead ? <Lead story={lead} open={openId === lead.id} onToggle={() => setOpenId(openId === lead.id ? null : lead.id)} /> : null}
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {rest.map((story) => (
              <Card
                key={story.id}
                story={story}
                open={openId === story.id}
                onToggle={() => setOpenId(openId === story.id ? null : story.id)}
              />
            ))}
          </div>
        </div>
      )}
    </main>
  );
}

function Lead({ story, open, onToggle }: { story: FeedStory; open: boolean; onToggle: () => void }) {
  return (
    <article className="grid gap-6 border-b border-line pb-8 md:grid-cols-3">
      <div className="md:col-span-2">
        <h2 className="text-3xl font-semibold tracking-tight">{story.title}</h2>
        {story.summary ? <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{story.summary}</p> : null}
        <p className="mt-4 text-xs text-faint">{when(story.publishedAt)}</p>
        <Sources story={story} open={open} onToggle={onToggle} />
      </div>
      {story.image ? <Photo src={story.image} /> : null}
    </article>
  );
}

function Card({ story, open, onToggle }: { story: FeedStory; open: boolean; onToggle: () => void }) {
  return (
    <article className="flex flex-col rounded-xl border border-line bg-surface p-4">
      {story.image ? <Photo src={story.image} /> : null}
      <h3 className="mt-3 text-base font-medium leading-snug">{story.title}</h3>
      <p className="mt-2 text-xs text-faint">{when(story.publishedAt)}</p>
      <Sources story={story} open={open} onToggle={onToggle} />
    </article>
  );
}

function Sources({ story, open, onToggle }: { story: FeedStory; open: boolean; onToggle: () => void }) {
  const first = story.sources[0];
  if (!first) return null;
  return (
    <div className="mt-3">
      <a href={first.url} className="text-sm text-accent">
        {first.name}
      </a>
      {story.sources.length > 1 ? (
        <button type="button" onClick={onToggle} className="ml-3 min-h-11 text-xs text-muted">
          {open ? "Fechar fontes" : `+${story.sources.length - 1} fontes`}
        </button>
      ) : null}
      {open ? (
        <ul className="mt-2 space-y-1">
          {story.sources.slice(1).map((source) => (
            <li key={source.url}>
              <a href={source.url} className="text-sm text-muted hover:text-fg">
                {source.name}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Photo({ src }: { src: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <img
      src={src}
      alt=""
      onError={() => setHidden(true)}
      className="aspect-[16/10] w-full rounded-lg object-cover"
    />
  );
}
