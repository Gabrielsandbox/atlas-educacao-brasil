"use server";

import { getCurrentUser } from "@/lib/auth";
import { getStories } from "@/lib/data/feed";
import { searchIndicators } from "@/lib/data/market";
import { searchMunicipios } from "@/lib/escola/territorio";
import { SECTIONS, SEGMENT_SECTION } from "@/lib/market/sections";

export type PaletteResults = {
  cities: { id: string; nome: string; uf: string; mat: number }[];
  indicators: { slug: string; name: string; href: string; section: string }[];
  stories: { id: number; title: string; url: string; source: string }[];
};

const EMPTY: PaletteResults = { cities: [], indicators: [], stories: [] };

/** Resultados da paleta de comandos: municípios, indicadores e notícias para o termo. */
export async function paletteSearch(query: string): Promise<PaletteResults> {
  await getCurrentUser();
  const term = query.trim().slice(0, 60);
  if (term.length < 2) return EMPTY;

  // Notícias e indicadores vêm do banco; uma falha ali não derruba os municípios, que são locais.
  const [indicators, stories] = await Promise.all([
    searchIndicators(term).catch(() => []),
    getStories({ query: term, limit: 4 }).catch(() => []),
  ]);

  return {
    cities: searchMunicipios(term)
      .slice(0, 5)
      .map((city) => ({ id: city.id, nome: city.nome, uf: city.uf, mat: city.mat })),
    indicators: indicators.slice(0, 4).map((indicator) => {
      const section = SEGMENT_SECTION[indicator.segment];
      return {
        slug: indicator.slug,
        name: indicator.name,
        href: section ? `/mercado/${section}` : "/descubra#mercado",
        section: SECTIONS.find((item) => item.slug === section)?.label ?? "Mercado",
      };
    }),
    stories: stories
      .filter((story) => story.sources.length > 0)
      .map((story) => ({ id: story.id, title: story.title, url: story.sources[0].url, source: story.sources[0].name })),
  };
}

/** Municípios para o campo de cidade da ficha. */
export async function searchCities(query: string): Promise<{ id: string; nome: string; uf: string }[]> {
  await getCurrentUser();
  return searchMunicipios(query.trim().slice(0, 60)).map((city) => ({ id: city.id, nome: city.nome, uf: city.uf }));
}
