import type { Metadata } from "next";
import { Suspense } from "react";

import { ConcorrentesView } from "@/components/escola/lugar-views";
import { MarketPageSkeleton } from "@/components/market/market-ui";
import { getCompetition, pickRaio } from "@/lib/data/lugar";
import { requireSchool } from "@/lib/data/school";
import { escolasMeta } from "@/lib/escola/escolas";

export const metadata: Metadata = { title: "Concorrentes" };

type Props = PageProps<"/lugar/concorrentes">;

async function Content({ searchParams }: Props) {
  const [school, params] = await Promise.all([requireSchool(), searchParams]);
  const raio = pickRaio(params.raio);
  const busca = String((Array.isArray(params.escola) ? params.escola[0] : params.escola) ?? "").slice(0, 80);
  const view = await getCompetition(school.profile, school.municipio, raio, busca);
  return <ConcorrentesView school={school} view={view} raio={raio} ano={escolasMeta.ano} />;
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Lugar" />}>
      <Content {...props} />
    </Suspense>
  );
}
