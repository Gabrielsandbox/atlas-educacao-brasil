"use client";

import { Check, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { buttonClass } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { savePlanIntent } from "@/lib/actions/school";
import { cn } from "@/lib/cn";
import { plans, type PlanIntent } from "@/lib/escola/account";

const FEATURED = "instituicao";

function money(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

/**
 * Os três planos, com alternância mensal/anual. Com sessão, escolher reserva o
 * plano na conta; sem sessão (landing), o botão leva ao cadastro.
 */
export function PlanPicker({ signedIn, intent: initialIntent }: { signedIn: boolean; intent?: PlanIntent | null }) {
  const [annual, setAnnual] = useState(initialIntent ? initialIntent.billingInterval === "anual" : true);
  const [intent, setIntent] = useState(initialIntent ?? null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [, startTransition] = useTransition();

  function choose(planCode: string) {
    const billingInterval = annual ? "anual" : "mensal";
    setBusy(planCode);
    setNote(null);
    startTransition(async () => {
      const result = await savePlanIntent(planCode, billingInterval);
      if (result.error) {
        setNote({ tone: "error", text: result.error });
      } else {
        setIntent({ planCode, billingInterval, status: "aguardando_provedor" });
        setNote({ tone: "success", text: "Plano reservado nesta conta. Nenhum valor foi cobrado." });
      }
      setBusy(null);
    });
  }

  return (
    <div>
      <div className="flex justify-center">
        <div role="group" aria-label="Cobrança" className="flex rounded-full bg-well p-1 text-sm">
          {[
            { label: "Mensal", on: !annual, set: () => setAnnual(false) },
            { label: "Anual", on: annual, set: () => setAnnual(true) },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={option.on}
              onClick={option.set}
              className={cn(
                "h-9 rounded-full px-5 font-medium transition-colors",
                option.on ? "bg-surface text-ink ring-1 ring-line" : "text-ink-2 hover:text-ink",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-8 grid items-stretch gap-5 lg:grid-cols-3">
        {plans.map((plan) => {
          const featured = plan.id === FEATURED;
          const price = plan.monthly == null ? null : annual ? plan.annual : plan.monthly;
          const selected = intent?.planCode === plan.id;
          const label = selected ? "Reservado" : price === 0 ? "Começar grátis" : "Reservar plano";
          return (
            <li
              key={plan.id}
              className={cn(
                "flex flex-col rounded-card bg-surface p-6",
                featured ? "border-2 border-brand" : "border border-line",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-ink">{plan.name}</h3>
                {featured ? (
                  <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-strong">Mais usado</span>
                ) : null}
              </div>
              <p className="mt-1 text-sm text-ink-2">{plan.blurb}</p>
              <p className="mt-6 text-[2.25rem] leading-none font-semibold tracking-tight text-ink">
                {price == null ? "Sob consulta" : money(price)}
              </p>
              <p className="mt-2 text-sm text-ink-3">{price == null ? "conversa com a equipe" : annual ? "por ano" : "por mês"}</p>
              <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-sm text-ink-2">
                {plan.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-strong" />
                    {item}
                  </li>
                ))}
              </ul>
              {signedIn ? (
                <button
                  type="button"
                  disabled={busy !== null || selected}
                  onClick={() => choose(plan.id)}
                  className={buttonClass(featured ? "primary" : "secondary", "mt-8 h-11 w-full")}
                >
                  {busy === plan.id ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : null}
                  {label}
                </button>
              ) : (
                <Link href="/criar-conta" className={buttonClass(featured ? "primary" : "secondary", "mt-8 h-11 w-full")}>
                  {price === 0 ? "Começar grátis" : "Criar conta"}
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      {note ? (
        <div className="mx-auto mt-6 max-w-md">
          <Notice tone={note.tone}>{note.text}</Notice>
        </div>
      ) : null}
    </div>
  );
}
