import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/market/market-ui";
import { PlanPicker } from "@/components/site/plan-picker";
import { getPlanIntent } from "@/lib/data/school";

export const metadata: Metadata = { title: "Planos" };

async function Plans() {
  return <PlanPicker signedIn intent={await getPlanIntent()} />;
}

export default function PlansPage() {
  return (
    <>
      <PageHeader title="Planos" headline="Um recorte para cada instituição" />
      <p className="-mt-2 mb-8 max-w-2xl text-ink-2">
        A cobrança só começa quando o provedor de pagamento estiver ligado. Até lá, a escolha fica na conta.
      </p>
      <Suspense fallback={<div className="skeleton h-96 w-full rounded-card" />}>
        <Plans />
      </Suspense>
    </>
  );
}
