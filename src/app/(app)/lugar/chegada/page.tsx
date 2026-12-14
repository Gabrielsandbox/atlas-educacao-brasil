import type { Metadata } from "next";
import { Suspense } from "react";

import { ChegadaView } from "@/components/escola/lugar-views";
import { MarketPageSkeleton } from "@/components/market/market-ui";
import { requireSchool } from "@/lib/data/school";
import { chegada, entradaDaFicha, nascimentosFonte } from "@/lib/escola/chegada";

export const metadata: Metadata = { title: "Quem vai chegar" };

async function Content() {
  const school = await requireSchool();
  const dados = school.municipio ? chegada(school.municipio.id, new Date().getFullYear()) : null;
  return <ChegadaView school={school} dados={dados} foco={entradaDaFicha(school.profile.teachingLevel)} fonte={nascimentosFonte} />;
}

export default function Page() {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Lugar" />}>
      <Content />
    </Suspense>
  );
}
