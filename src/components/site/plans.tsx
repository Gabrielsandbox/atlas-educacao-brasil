import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { plans, type PlanIntent } from "@/lib/account";
import { getPlanIntent, savePlanIntent } from "@/lib/account.functions";

function money(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

export function Plans({ heading = true }: { heading?: boolean }) {
  const [annual, setAnnual] = useState(true);
  const [intent, setIntent] = useState<PlanIntent | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const { user, isPending } = useCurrentUserState();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    let live = true;
    getPlanIntent()
      .then((row) => {
        if (live) setIntent(row);
      })
      .catch(() => {
        if (live) setIntent(null);
      });
    return () => {
      live = false;
    };
  }, [user?.id]);

  async function choose(planId: string) {
    const interval = annual ? "anual" : "mensal";
    if (isPending) return;
    if (!user) {
      await navigate({
        to: "/login",
        search: { modo: "criar", plano: planId, intervalo: interval },
      });
      return;
    }
    setBusy(planId);
    setNote("");
    try {
      await savePlanIntent({ data: { planCode: planId, billingInterval: interval } });
      setIntent({ planCode: planId, billingInterval: interval, status: "aguardando_provedor" });
      setNote("Plano reservado nesta conta. Nenhum valor foi cobrado.");
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Não foi possível reservar o plano.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section id="planos" className="mx-auto max-w-6xl px-4 py-20">
      {heading ? (
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-accent">Planos</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Um recorte para cada instituição</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            A cobrança só começa quando o provedor de pagamento estiver ligado. Até lá, a escolha fica na conta.
          </p>
        </div>
      ) : null}
      <div className="mt-8 flex justify-center">
        <div className="relative grid w-56 grid-cols-2 rounded-full border border-line bg-surface p-1" role="group" aria-label="Cobrança">
          <span
            aria-hidden
            className={
              "col-start-1 row-start-1 rounded-full bg-fg transition-transform duration-200 ease-out " +
              (annual ? "translate-x-full" : "translate-x-0")
            }
          />
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={"relative z-10 col-start-1 row-start-1 min-h-11 text-sm " + (!annual ? "text-bg" : "text-muted")}
          >
            Mensal
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={"relative z-10 col-start-2 row-start-1 min-h-11 text-sm " + (annual ? "text-bg" : "text-muted")}
          >
            Anual
          </button>
        </div>
      </div>
      <div className="mt-8 grid items-stretch gap-4 lg:grid-cols-3">
        {plans.map((plan) => {
          const featured = plan.id === "instituicao";
          const price = plan.monthly == null ? null : annual ? plan.annual : plan.monthly;
          const selected = intent?.planCode === plan.id;
          return (
            <article
              key={plan.id}
              className={
                "flex flex-col rounded-xl border bg-surface p-6 transition-transform duration-200 ease-out hover:-translate-y-1 " +
                (featured ? "border-accent" : "border-line hover:border-accent")
              }
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-medium uppercase tracking-wide text-muted">{plan.name}</h3>
                {featured ? (
                  <span className="rounded-full bg-accent px-2 py-1 text-xs font-medium text-bg">Mais usado</span>
                ) : null}
              </div>
              <p className="mt-3 text-sm text-muted">{plan.blurb}</p>
              <p key={`${plan.id}-${annual ? "a" : "m"}-${price ?? "x"}`} className="enter mt-6 font-mono text-4xl tabular-nums tracking-tight">
                {price == null ? "Sob consulta" : price === 0 ? "R$ 0" : money(price)}
              </p>
              <p className="mt-1 text-xs text-faint">{price == null ? "conversa com a equipe" : annual ? "por ano" : "por mês"}</p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {plan.items.map((item) => (
                  <li key={item} className="flex gap-2 text-muted">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={busy === plan.id}
                onClick={() => void choose(plan.id)}
                className={
                  "mt-8 min-h-11 rounded-md text-sm font-medium disabled:opacity-60 " +
                  (featured ? "bg-accent text-bg" : "bg-raised text-fg")
                }
              >
                {selected ? "Reservado" : busy === plan.id ? "Reservando…" : price === 0 ? "Começar grátis" : "Reservar plano"}
              </button>
            </article>
          );
        })}
      </div>
      {note ? <p className="mt-6 text-center text-sm text-muted">{note}</p> : null}
    </section>
  );
}
