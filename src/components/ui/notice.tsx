import { CircleAlert, CircleCheck } from "lucide-react";

import { cn } from "@/lib/cn";

/** Aviso de formulário: erro (role=alert) ou confirmação (role=status). */
export function Notice({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  const Icon = tone === "error" ? CircleAlert : CircleCheck;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-control px-3 py-2.5 text-sm",
        tone === "error" ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-strong",
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
