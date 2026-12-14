import type { Metadata } from "next";
import { Suspense } from "react";

import { FerramentasView } from "@/components/escola/views";
import { MarketPageSkeleton } from "@/components/market/market-ui";
import { requireSchool } from "@/lib/data/school";

export const metadata: Metadata = { title: "Ferramentas" };

async function Content({ searchParams }: PageProps<"/ferramentas">) {
  const { categoria } = await searchParams;
  return <FerramentasView school={await requireSchool()} categoria={typeof categoria === "string" ? categoria : undefined} />;
}

export default function Page(props: PageProps<"/ferramentas">) {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Ferramentas" />}>
      <Content {...props} />
    </Suspense>
  );
}
