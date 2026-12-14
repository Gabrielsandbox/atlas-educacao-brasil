import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { InstitutionForm } from "@/components/escola/institution-form";
import { getProfile } from "@/lib/data/school";
import { emptyProfile } from "@/lib/escola/account";
import { HOME_PATH } from "@/lib/navigation";

export const metadata: Metadata = { title: "Instituição" };

async function Form() {
  const profile = await getProfile();
  return (
    <>
      {profile ? (
        <Link href={HOME_PATH} className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand-strong underline-offset-4 hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Voltar ao início
        </Link>
      ) : (
        <p className="mb-2 text-sm font-semibold text-brand-strong">Último passo antes de entrar</p>
      )}
      <h1 className="mb-8 text-3xl leading-tight font-medium text-ink">A instituição</h1>
      <InstitutionForm profile={profile ?? emptyProfile} editing={Boolean(profile)} />
    </>
  );
}

export default function InstitutionPage() {
  return (
    <Suspense fallback={<div aria-busy="true"><div className="skeleton h-9 w-48" /><div className="skeleton mt-8 h-96 w-full" /><span className="sr-only">Carregando a ficha…</span></div>}>
      <Form />
    </Suspense>
  );
}
