import type { Metadata } from "next";
import { Suspense } from "react";

import { LugarView } from "@/components/escola/views";
import { MarketPageSkeleton } from "@/components/market/market-ui";
import { requireSchool } from "@/lib/data/school";

export const metadata: Metadata = { title: "Lugar" };

async function Content() {
  return <LugarView school={await requireSchool()} />;
}

export default function Page() {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Lugar" />}>
      <Content />
    </Suspense>
  );
}
