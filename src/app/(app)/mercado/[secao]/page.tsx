import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { MarketPageSkeleton } from "@/components/market/market-ui";
import { Basica } from "@/components/market/sections/basica";
import { Financiamento } from "@/components/market/sections/financiamento";
import { Profissional } from "@/components/market/sections/profissional";
import { Qualidade } from "@/components/market/sections/qualidade";
import { Superior } from "@/components/market/sections/superior";
import { Territorio } from "@/components/market/sections/territorio";
import { SECTIONS, isSection } from "@/lib/market/sections";

type Props = PageProps<"/mercado/[secao]">;

export function generateStaticParams() {
  return SECTIONS.map((section) => ({ secao: section.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { secao } = await params;
  return { title: SECTIONS.find((section) => section.slug === secao)?.label ?? "Mercado" };
}

async function Section({ params, searchParams }: Props) {
  const { secao } = await params;
  if (!isSection(secao)) notFound();
  const { ano, ordem, q } = await searchParams;

  switch (secao) {
    case "basica":
      return <Basica ano={ano} />;
    case "superior":
      return <Superior ano={ano} />;
    case "profissional":
      return <Profissional />;
    case "qualidade":
      return <Qualidade />;
    case "financiamento":
      return <Financiamento />;
    case "territorio":
      return <Territorio ordem={ordem} q={q} />;
  }
}

export default function SectionPage(props: Props) {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Mercado" />}>
      <Section {...props} />
    </Suspense>
  );
}
