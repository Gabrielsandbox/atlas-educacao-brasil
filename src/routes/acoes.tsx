import { createFileRoute } from "@tanstack/react-router";
import { AcoesView } from "@/components/acoes/acoes-view";
import { AccountGate } from "@/components/shell/account-gate";
import { AppShell } from "@/components/shell/app-shell";

export const Route = createFileRoute("/acoes")({
  component: AcoesPage,
});

function AcoesPage() {
  return (
    <AccountGate>
      <AppShell current="acoes">
        <AcoesView />
      </AppShell>
    </AccountGate>
  );
}
