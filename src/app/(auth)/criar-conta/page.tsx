import type { Metadata } from "next";
import Link from "next/link";

import { SignUpForm } from "@/components/auth/auth-forms";
import { AuthFooter, AuthHeader, authLinkClass } from "@/components/auth/auth-header";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignUpPage() {
  return (
    <>
      <AuthHeader title="Criar conta">Acompanhe o feed, consulte o mercado e guarde o que importa.</AuthHeader>
      <SignUpForm />
      <AuthFooter>
        Já tem conta?{" "}
        <Link href="/entrar" className={authLinkClass}>
          Entrar
        </Link>
      </AuthFooter>
    </>
  );
}
