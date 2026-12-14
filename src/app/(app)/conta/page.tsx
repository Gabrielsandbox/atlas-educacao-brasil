import type { Metadata } from "next";
import { Suspense } from "react";

import { ProfileForm, SignOutButton } from "@/components/auth/account-forms";
import { NewPasswordForm } from "@/components/auth/auth-forms";
import { PageHeader, Panel } from "@/components/market/market-ui";
import { limitMessage, renewalDay } from "@/lib/assistente/usage";
import { getCurrentUser } from "@/lib/auth";
import { getUsageSummary } from "@/lib/data/assistant";
import { formatCount, formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Conta" };

async function Profile() {
  const user = await getCurrentUser();
  return <ProfileForm name={user.name} email={user.email} />;
}

async function AssistantUsage() {
  const usage = await getUsageSummary();
  if (!usage) return <p className="text-sm text-ink-2">Não foi possível ler o uso agora. Recarregue a página.</p>;

  const percent = Math.round(usage.percentual);
  const limit = limitMessage(usage);
  const figures = [
    { label: "Perguntas neste mês", value: formatNumber(usage.perguntas) },
    { label: "Perguntas hoje", value: `${formatNumber(usage.perguntas_hoje)} de ${formatNumber(usage.limite_diario)}` },
    { label: "Tokens lidos", value: formatCount(usage.tokens_entrada) },
    { label: "Tokens escritos", value: formatCount(usage.tokens_saida) },
  ];

  return (
    <div className="max-w-md">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-2xl font-semibold text-ink">{percent}%</p>
        {usage.renova_em ? <p className="text-sm text-ink-3">Renova em {renewalDay(usage.renova_em)}</p> : null}
      </div>
      <div
        role="progressbar"
        aria-label="Franquia do assistente usada neste mês"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-2 h-2 overflow-hidden rounded-full bg-sunken"
      >
        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(percent, usage.perguntas > 0 ? 2 : 0)}%` }} />
      </div>
      {limit ? <p className="mt-3 text-sm text-ink-2">{limit}</p> : null}
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
        {figures.map((item) => (
          <div key={item.label}>
            <dt className="text-sm text-ink-3">{item.label}</dt>
            <dd className="mt-0.5 font-medium text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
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
        <Panel
          title="Uso do assistente"
          description="Cada pergunta consome tokens do modelo. A franquia é mensal e as consultas do analista contam dentro dela."
        >
          <Suspense fallback={<div className="skeleton h-40 w-full max-w-md" />}>
            <AssistantUsage />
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
