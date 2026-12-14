export type FeedSource = {
  name: string;
  url: string;
  title: string;
};

export type FeedStory = {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  image: string;
  topics: string[];
  sources: FeedSource[];
};

export const feedTopics = [
  { id: "tudo", label: "Tudo" },
  { id: "basica", label: "Básica" },
  { id: "superior", label: "Superior" },
  { id: "profissional", label: "Profissional" },
  { id: "financiamento", label: "Financiamento" },
] as const;

export type FeedTopicId = (typeof feedTopics)[number]["id"];
