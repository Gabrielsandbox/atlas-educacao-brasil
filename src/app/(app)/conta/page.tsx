import type { Metadata } from "next";
import { Suspense } from "react";

import { ProfileForm, SignOutButton } from "@/components/auth/account-forms";
import { NewPasswordForm } from "@/components/auth/auth-forms";
import { PageHeader, Panel } from "@/components/market/market-ui";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Conta" };

async function Profile() {
  const user = await getCurrentUser();
  return <ProfileForm name={user.name} email={user.email} />;
}

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Conta" />
      <div className="flex max-w-2xl flex-col gap-6">
        <Panel title="Seus dados">
          <Suspense fallback={<div className="skeleton h-44 w-full max-w-md" />}>
            <Profile />
          </Suspense>
        </Panel>
        <Panel title="Senha">
          <div className="max-w-md">
            <NewPasswordForm />
          </div>
        </Panel>
        <Panel title="Sessão" description="Sair encerra a sessão neste navegador.">
          <SignOutButton />
        </Panel>
      </div>
    </>
  );
}
