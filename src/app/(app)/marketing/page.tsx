import type { Metadata } from "next";
import { Suspense } from "react";

import { MarketingView } from "@/components/escola/views";
import { MarketPageSkeleton } from "@/components/market/market-ui";
import { requireSchool } from "@/lib/data/school";

export const metadata: Metadata = { title: "Marketing" };

async function Content() {
  return <MarketingView school={await requireSchool()} />;
}

export default function Page() {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Marketing" />}>
      <Content />
    </Suspense>
  );
}
