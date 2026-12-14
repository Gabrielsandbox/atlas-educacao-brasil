import { TOPICS, type Story } from "@/lib/data/feed";
import { formatRelative } from "@/lib/format";

import { SaveButton } from "./save-button";
import { StoryImage } from "./story-image";

const TOPIC_LABEL: Record<string, string> = Object.fromEntries(TOPICS.map((topic) => [topic.slug, topic.label]));

function Sources({ story }: { story: Story }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Fontes">
      {story.sources.map((source) => (
        <li key={source.url}>
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-7 items-center rounded-full border border-line-strong px-2.5 text-xs font-medium text-ink-2 hover:border-ink-3 hover:text-ink"
          >
            {source.name}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Meta({ story, now }: { story: Story; now: Date }) {
  const topics = story.topics.map((topic) => TOPIC_LABEL[topic]).filter(Boolean);
  return (
    <p className="flex flex-wrap gap-x-3 text-sm text-ink-3">
      <time dateTime={story.publishedAt}>{formatRelative(story.publishedAt, now)}</time>
      {topics.length ? <span>{topics.join(", ")}</span> : null}
    </p>
  );
}

function TitleLink({ story, className }: { story: Story; className: string }) {
  return (
    <a href={story.sources[0]?.url} target="_blank" rel="noopener noreferrer" className={`${className} underline-offset-4 hover:underline`}>
      {story.title}
    </a>
  );
}

/** Destaque do feed: o assunto mais recente, com imagem grande. */
export function LeadStory({ story, now }: { story: Story; now: Date }) {
  return (
    <article className="grid gap-6 rounded-card border border-line bg-surface p-5 md:grid-cols-2 md:p-6">
      {story.imageUrl ? <StoryImage src={story.imageUrl} className="aspect-[16/10] md:h-full" /> : null}
      <div className={story.imageUrl ? "flex flex-col" : "flex flex-col md:col-span-2"}>
        <Meta story={story} now={now} />
        <h2 className="mt-2 font-serif text-[1.75rem] leading-[1.15] font-medium text-ink text-balance">
          <TitleLink story={story} className="" />
        </h2>
        {story.summary ? <p className="mt-3 max-w-[65ch] text-ink-2">{story.summary}</p> : null}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <Sources story={story} />
          <SaveButton storyId={story.id} saved={story.saved} title={story.title} />
        </div>
      </div>
    </article>
  );
}

export function StoryCard({ story, now }: { story: Story; now: Date }) {
  return (
    <article className="flex flex-col rounded-card border border-line bg-surface p-4">
      {story.imageUrl ? <StoryImage src={story.imageUrl} className="mb-4 aspect-[16/9]" /> : null}
      <Meta story={story} now={now} />
      <h2 className="mt-1.5 font-serif text-xl leading-snug font-medium text-ink">
        <TitleLink story={story} className="" />
      </h2>
      {story.summary ? <p className="mt-2 line-clamp-3 text-sm text-ink-2">{story.summary}</p> : null}
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <Sources story={story} />
        <SaveButton storyId={story.id} saved={story.saved} title={story.title} />
      </div>
    </article>
  );
}

export function StoryGrid({ stories, now }: { stories: Story[]; now: Date }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
      {stories.map((story) => (
        <StoryCard key={story.id} story={story} now={now} />
      ))}
    </div>
  );
}

export function StoryGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-busy="true" className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-card border border-line bg-surface p-4">
          <div className="skeleton aspect-[16/9] w-full" />
          <div className="skeleton mt-4 h-4 w-24" />
          <div className="skeleton mt-2 h-6 w-full" />
          <div className="skeleton mt-2 h-6 w-2/3" />
        </div>
      ))}
      <span className="sr-only">Carregando as notícias…</span>
    </div>
  );
}
