import { createFileRoute } from "@tanstack/react-router";
import { LugarView } from "@/components/lugar/lugar-view";
import { AccountGate } from "@/components/shell/account-gate";
import { AppShell } from "@/components/shell/app-shell";

export const Route = createFileRoute("/lugar")({
  component: LugarPage,
});

function LugarPage() {
  return (
    <AccountGate>
      <AppShell current="lugar">
        <LugarView />
      </AppShell>
    </AccountGate>
  );
}
