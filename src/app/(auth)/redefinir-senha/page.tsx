import type { Metadata } from "next";

import { NewPasswordForm } from "@/components/auth/auth-forms";
import { AuthHeader } from "@/components/auth/auth-header";

export const metadata: Metadata = { title: "Nova senha" };

export default function NewPasswordPage() {
  return (
    <>
      <AuthHeader title="Criar uma senha nova" />
      <NewPasswordForm doneHref="/assistente" />
    </>
  );
}
