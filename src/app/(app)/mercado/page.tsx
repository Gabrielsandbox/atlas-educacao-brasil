import type { Metadata } from "next";
import { Suspense } from "react";

import { MarketPageSkeleton } from "@/components/market/market-ui";
import { Panorama } from "@/components/market/sections/panorama";

export const metadata: Metadata = { title: "Mercado" };

export default function MarketPage() {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Panorama" />}>
      <Panorama />
    </Suspense>
  );
}
