"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { deleteThread } from "@/lib/actions/agent";
import type { ThreadSummary } from "@/lib/data/school";

type Row = ThreadSummary & { when: string };

/** Todas as conversas, com a opção de apagar. Apagar pede confirmação na própria linha. */
export function ThreadList({ threads }: { threads: Row[] }) {
  const [rows, setRows] = useState(threads);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function remove(id: string) {
    setError("");
    startTransition(async () => {
      const result = await deleteThread(id);
      if (result.error) {
        setError(`${result.error} Tente de novo.`);
      } else {
        setRows((current) => current.filter((row) => row.id !== id));
      }
      setConfirming(null);
    });
  }

  return (
    <>
      {error ? (
        <p role="alert" className="mx-5 mt-3 rounded-control bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <ul className="mt-2 divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id} className="flex min-h-14 items-center gap-3 px-5 py-2">
            <Link href={`/assistente?t=${row.id}`} className="min-w-0 flex-1 py-1 underline-offset-4 hover:underline">
              <span className="block truncate font-medium text-ink">{row.title}</span>
              <span className="block text-sm text-ink-3">{row.when}</span>
            </Link>
            {confirming === row.id ? (
              <span className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(row.id)}
                  className="h-9 rounded-control bg-danger-solid px-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  Apagar conversa
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setConfirming(null)}
                  className="h-9 rounded-control border border-line-strong px-3 text-sm font-medium text-ink-2 hover:text-ink"
                >
                  Manter
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(row.id)}
                aria-label={`Apagar a conversa ${row.title}`}
                className="flex size-10 shrink-0 items-center justify-center rounded-control text-ink-3 transition-colors hover:bg-sunken hover:text-danger"
              >
                <Trash2 aria-hidden className="size-[18px]" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {rows.length === 0 ? <p className="px-5 pb-5 text-ink-2">Nenhuma conversa por aqui.</p> : null}
    </>
  );
}
