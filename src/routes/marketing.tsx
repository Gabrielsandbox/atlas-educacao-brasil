import { createFileRoute } from "@tanstack/react-router";
import { MarketingView } from "@/components/marketing/marketing-view";
import { AccountGate } from "@/components/shell/account-gate";
import { AppShell } from "@/components/shell/app-shell";

export const Route = createFileRoute("/marketing")({
  component: MarketingPage,
});

function MarketingPage() {
  return (
    <AccountGate>
      <AppShell current="marketing">
        <MarketingView />
      </AppShell>
    </AccountGate>
  );
}
