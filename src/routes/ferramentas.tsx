import { createFileRoute } from "@tanstack/react-router";
import { FerramentasView } from "@/components/ferramentas/ferramentas-view";
import { AccountGate } from "@/components/shell/account-gate";
import { AppShell } from "@/components/shell/app-shell";

export const Route = createFileRoute("/ferramentas")({
  component: FerramentasPage,
});

function FerramentasPage() {
  return (
    <AccountGate>
      <AppShell current="ferramentas">
        <FerramentasView />
      </AppShell>
    </AccountGate>
  );
}
