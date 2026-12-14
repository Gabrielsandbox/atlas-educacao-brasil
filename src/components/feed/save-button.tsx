"use client";

import { Bookmark } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";

import { setStorySaved } from "@/lib/actions/stories";
import { cn } from "@/lib/cn";

/** Guarda o assunto nos Salvos. A marcação muda na hora e volta atrás se o servidor recusar. */
export function SaveButton({ storyId, saved, title }: { storyId: number; saved: boolean; title: string }) {
  const [committed, setCommitted] = useState(saved);
  const [optimistic, setOptimistic] = useOptimistic(committed);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();

  function toggle() {
    const next = !optimistic;
    setFailed(false);
    startTransition(async () => {
      setOptimistic(next);
      const result = await setStorySaved(storyId, next);
      if (result.error) setFailed(true);
      else setCommitted(next);
    });
  }

  return (
    <span className="inline-flex items-center gap-2">
      {failed ? (
        <span role="alert" className="text-xs text-danger">
          Não salvou. Tente de novo.
        </span>
      ) : null}
      <button
        type="button"
        aria-pressed={optimistic}
        aria-label={optimistic ? `Remover dos salvos: ${title}` : `Salvar: ${title}`}
        title={optimistic ? "Remover dos salvos" : "Salvar"}
        onClick={toggle}
        className={cn(
          "flex size-9 items-center justify-center rounded-full transition-colors hover:bg-sunken",
          optimistic ? "text-brand-strong" : "text-ink-3 hover:text-ink",
        )}
      >
        <Bookmark aria-hidden className="size-[18px]" fill={optimistic ? "currentColor" : "none"} />
      </button>
    </span>
  );
}
