import { createFileRoute } from "@tanstack/react-router";
import { Plans } from "@/components/site/plans";
import { SiteHeader } from "@/components/site/site-header";

export const Route = createFileRoute("/planos")({
  component: PlanosPage,
});

function PlanosPage() {
  return (
    <div className="min-h-screen bg-bg">
      <SiteHeader />
      <Plans />
    </div>
  );
}
