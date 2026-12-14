"use client";

import { Check, Copy, LoaderCircle, Pause, Play, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { createIntegration, deleteIntegration, setIntegrationStatus } from "@/lib/actions/integrations";
import { cn } from "@/lib/cn";
import type { Integration } from "@/lib/data/integrations";
import { formatNumber, formatRelative } from "@/lib/format";

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        });
      }}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-ink-2 hover:text-ink"
    >
      {copied ? <Check aria-hidden className="size-4 text-brand-strong" /> : <Copy aria-hidden className="size-4" />}
      {copied ? "Copiado" : label}
    </button>
  );
}

/** Lista as integrações e cria novas. A chave de uma integração nova aparece uma vez só. */
export function IntegrationManager({ integrations, origin, now }: { integrations: Integration[]; origin: string; now: string }) {
  const [name, setName] = useState("");
  const [created, setCreated] = useState<{ key: string; name: string } | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function create(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await createIntegration(name);
      if (result.ok) {
        setCreated({ key: result.key, name: result.name });
        setName("");
      } else {
        setError(result.error);
      }
    });
  }

  const act = (run: () => Promise<{ error?: string }>) =>
    startTransition(async () => {
      const result = await run();
      setError(result.error ?? "");
      setConfirming(null);
    });

  const example = `curl -X POST ${origin}/api/v1/matriculas \\
  -H "Authorization: Bearer ${created?.key ?? "SUA_CHAVE"}" \\
  -H "Content-Type: application/json" \\
  -d '{"registros":[{"id":"M-1001","turma_id":"T-3A","ano_letivo":2026,"etapa":"fundamental_1","serie":"3º ano","turno":"manha","situacao":"ativa"}]}'`;

  return (
    <div className="flex flex-col gap-6">
      {error ? <Notice tone="error">{error}</Notice> : null}

      {created ? (
        <section aria-labelledby="chave-nova" className="card border-brand p-5">
          <h2 id="chave-nova" className="font-semibold text-ink">
            Chave de “{created.name}”
          </h2>
          <p className="mt-1 text-sm text-ink-2">Copie agora. Por segurança, ela não aparece de novo: aqui fica guardado só o começo dela.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-control bg-sunken px-3 py-2 font-mono text-sm text-ink">{created.key}</code>
            <CopyButton text={created.key} label="Copiar chave" />
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-ink">Primeiro envio</p>
            <CopyButton text={example} label="Copiar comando" />
          </div>
          <pre className="mt-2 overflow-x-auto rounded-control bg-board p-4 font-mono text-[13px] leading-relaxed text-chalk">{example}</pre>
        </section>
      ) : null}

      <section aria-labelledby="integracoes-lista" className="card">
        <h2 id="integracoes-lista" className="px-5 pt-5 font-semibold text-ink">
          Sistemas ligados
        </h2>
        {integrations.length === 0 ? (
          <p className="px-5 pt-2 pb-5 text-ink-2">Nenhum sistema ligado ainda. Crie a primeira integração abaixo e envie os dados pela API.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {integrations.map((integration) => (
              <li key={integration.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-medium text-ink">
                    {integration.name}
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        integration.status === "ativa" ? "bg-brand-soft text-brand-strong" : "bg-sunken text-ink-2",
                      )}
                    >
                      {integration.status === "ativa" ? "Ativa" : "Pausada"}
                    </span>
                  </p>
                  <p className="text-sm text-ink-3">
                    {integration.keyPrefix ? `Chave ${integration.keyPrefix}…` : "Sem chave ativa"}
                    {", "}
                    {integration.lastReceivedAt
                      ? `${formatNumber(integration.recordsReceived)} registros recebidos, último envio ${formatRelative(integration.lastReceivedAt, new Date(now))}`
                      : "ainda sem envios"}
                  </p>
                </div>
                {confirming === integration.id ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-ink-2">Apagar a integração e os dados dela?</span>
                    <Button variant="secondary" className="h-9 border-danger text-danger" disabled={pending} onClick={() => act(() => deleteIntegration(integration.id))}>
                      Apagar tudo
                    </Button>
                    <Button variant="ghost" className="h-9" onClick={() => setConfirming(null)}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      className="h-9 px-3"
                      disabled={pending}
                      onClick={() => act(() => setIntegrationStatus(integration.id, integration.status === "ativa" ? "pausada" : "ativa"))}
                    >
                      {integration.status === "ativa" ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
                      {integration.status === "ativa" ? "Pausar" : "Reativar"}
                    </Button>
                    <Button variant="ghost" className="h-9 px-3" disabled={pending} onClick={() => setConfirming(integration.id)}>
                      <Trash2 aria-hidden className="size-4" />
                      Apagar
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={create} className="flex flex-wrap items-end gap-3 border-t border-line px-5 py-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <label htmlFor="integracao-nome" className="text-sm font-medium text-ink">
              Nova integração
            </label>
            <input
              id="integracao-nome"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              placeholder="Nome do sistema, como Sistema acadêmico ou CRM de captação"
              className="h-10 rounded-control border border-line-strong bg-surface px-3 text-[15px] text-ink placeholder:text-ink-3 hover:border-ink-3 focus-visible:outline-offset-0"
            />
          </div>
          <Button type="submit" disabled={pending || name.trim().length < 2}>
            {pending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : null}
            Criar e gerar chave
          </Button>
        </form>
      </section>
    </div>
  );
}
