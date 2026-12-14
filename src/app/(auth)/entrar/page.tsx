import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SignInForm } from "@/components/auth/auth-forms";
import { AuthFooter, AuthHeader, authLinkClass } from "@/components/auth/auth-header";
import { safeNextPath } from "@/lib/navigation";

export const metadata: Metadata = { title: "Entrar" };

async function Form({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const { next, erro } = await searchParams;
  return <SignInForm next={safeNextPath(typeof next === "string" ? next : undefined)} linkError={erro === "link"} />;
}

export default function SignInPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <>
      <AuthHeader title="Entrar na matricula.tech" />
      <Suspense fallback={<SignInForm />}>
        <Form searchParams={searchParams} />
      </Suspense>
      <AuthFooter>
        Ainda não tem conta?{" "}
        <Link href="/criar-conta" className={authLinkClass}>
          Criar conta
        </Link>
      </AuthFooter>
    </>
  );
}
