import { Suspense } from "react";

import { SectionTabs, SectionTabsView } from "@/components/market/section-tabs";

export default function MarketLayout({ children }: LayoutProps<"/mercado">) {
  return (
    <>
      <Suspense fallback={<SectionTabsView pathname={null} />}>
        <SectionTabs />
      </Suspense>
      {children}
    </>
  );
}
