import { createFileRoute } from "@tanstack/react-router";
import { FeedView } from "@/components/feed/feed-view";
import { AccountGate } from "@/components/shell/account-gate";
import { AppShell } from "@/components/shell/app-shell";

export const Route = createFileRoute("/feed")({
  component: FeedPage,
});

function FeedPage() {
  return (
    <AccountGate>
      <AppShell current="feed">
        <FeedView />
      </AppShell>
    </AccountGate>
  );
}
