import type { Metadata } from "next";
import { Suspense } from "react";

import { ReajusteView } from "@/components/escola/lugar-views";
import { MarketPageSkeleton } from "@/components/market/market-ui";
import { requireSchool } from "@/lib/data/school";
import { ipcaFonte, reajuste } from "@/lib/escola/reajuste";

export const metadata: Metadata = { title: "Reajuste" };

async function Content() {
  const school = await requireSchool();
  return <ReajusteView school={school} dados={reajuste(school.profile.state, school.profile.teachingLevel)} fonte={ipcaFonte} />;
}

export default function Page() {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Lugar" />}>
      <Content />
    </Suspense>
  );
}
