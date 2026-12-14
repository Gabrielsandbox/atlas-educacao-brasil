import type { Metadata } from "next";
import { Suspense } from "react";

import { AcoesView } from "@/components/escola/views";
import { MarketPageSkeleton } from "@/components/market/market-ui";
import { requireSchool } from "@/lib/data/school";

export const metadata: Metadata = { title: "Ações" };

async function Content() {
  return <AcoesView school={await requireSchool()} />;
}

export default function Page() {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Ações" />}>
      <Content />
    </Suspense>
  );
}
