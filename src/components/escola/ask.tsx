import { MessageSquareText } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/cn";

/** Leva uma pergunta pronta ao assistente, que a envia ao abrir. */
export function Ask({ q, children, className }: { q: string; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={`/assistente?q=${encodeURIComponent(q.slice(0, 500))}`}
      className={cn("-my-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-brand-strong underline-offset-4 hover:underline", className)}
    >
      <MessageSquareText aria-hidden className="size-4" />
      {children}
    </Link>
  );
}
