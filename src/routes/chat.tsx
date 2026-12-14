import { createFileRoute } from "@tanstack/react-router";
import { ChatScreen } from "@/components/chat/chat-screen";
import { AccountGate } from "@/components/shell/account-gate";

export const Route = createFileRoute("/chat")({
  validateSearch: (search: Record<string, unknown>) => ({
    t: typeof search.t === "string" ? search.t : undefined,
    q: typeof search.q === "string" ? search.q.slice(0, 500) : undefined,
  }),
  component: ChatPage,
});

function ChatPage() {
  const { t, q } = Route.useSearch();
  return (
    <AccountGate>
      <ChatScreen threadId={t} question={q} />
    </AccountGate>
  );
}
