import { createFileRoute } from "@tanstack/react-router";
import { AtlasApp } from "@/components/atlas/atlas-app";
import { AccountGate } from "@/components/shell/account-gate";
import { AppShell } from "@/components/shell/app-shell";

export const Route = createFileRoute("/atlas")({
  component: AtlasPage,
});

function AtlasPage() {
  return (
    <AccountGate>
      <AppShell current="mercado">
        <AtlasApp />
      </AppShell>
    </AccountGate>
  );
}
