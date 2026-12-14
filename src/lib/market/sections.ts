// Recortes da página Mercado. A ordem aqui é a ordem na navegação.

export const SECTIONS = [
  { slug: "basica", label: "Educação básica" },
  { slug: "superior", label: "Ensino superior" },
  { slug: "profissional", label: "Profissional" },
  { slug: "qualidade", label: "Qualidade" },
  { slug: "financiamento", label: "Financiamento" },
  { slug: "territorio", label: "Território" },
] as const;

export type SectionSlug = (typeof SECTIONS)[number]["slug"];

export function isSection(value: string): value is SectionSlug {
  return SECTIONS.some((section) => section.slug === value);
}

/** Segmento do indicador (coluna indicators.segment) → recorte que o exibe. */
export const SEGMENT_SECTION: Record<string, SectionSlug> = {
  basica: "basica",
  superior: "superior",
  profissional: "profissional",
  qualidade: "qualidade",
  financiamento: "financiamento",
};
