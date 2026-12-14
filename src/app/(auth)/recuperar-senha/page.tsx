import type { Metadata } from "next";
import Link from "next/link";

import { ResetRequestForm } from "@/components/auth/auth-forms";
import { AuthFooter, AuthHeader, authLinkClass } from "@/components/auth/auth-header";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function ResetRequestPage() {
  return (
    <>
      <AuthHeader title="Recuperar senha">Enviamos um link para você criar uma senha nova.</AuthHeader>
      <ResetRequestForm />
      <AuthFooter>
        Lembrou a senha?{" "}
        <Link href="/entrar" className={authLinkClass}>
          Entrar
        </Link>
      </AuthFooter>
    </>
  );
}
