import type { Metadata } from "next";
import { Suspense } from "react";

import { MarketPageSkeleton } from "@/components/market/market-ui";
import { Escola } from "@/components/market/sections/escola";

export const metadata: Metadata = { title: "Minha escola" };

export default function SchoolMarketPage() {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Minha escola" />}>
      <Escola />
    </Suspense>
  );
}
