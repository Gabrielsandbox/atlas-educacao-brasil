import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import { IntegrationManager } from "@/components/integracoes/integration-manager";
import { PageHeader, Panel } from "@/components/market/market-ui";
import { getIntegrations } from "@/lib/data/integrations";
import { FIELDS, MAX_BATCH, type Dataset } from "@/lib/integracoes/schema";

export const metadata: Metadata = { title: "Integrações" };

const DATASET_INFO: Record<Dataset, { title: string; text: string }> = {
  turmas: { title: "Turmas", text: "As turmas do ano, com as vagas. É o que permite calcular a ocupação." },
  matriculas: { title: "Matrículas", text: "Uma linha por matrícula, com etapa, turno e situação." },
  interessados: { title: "Interessados", text: "O funil de captação: de onde veio, se visitou, se matriculou." },
  cobrancas: { title: "Cobranças", text: "As mensalidades por competência, com desconto e situação." },
};

async function Manager() {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "";
  const protocol = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return <IntegrationManager integrations={await getIntegrations()} origin={`${protocol}://${host}`} now={new Date().toISOString()} />;
}

export default function IntegrationsPage() {
  return (
    <>
      <PageHeader title="Integrações" headline="Ligue os sistemas da instituição" />
      <p className="-mt-2 mb-6 max-w-2xl text-ink-2">
        O sistema acadêmico, o CRM e o financeiro enviam os dados para a matricula.tech. Eles aparecem em{" "}
        <Link href="/dados" className="font-medium text-brand-strong underline-offset-4 hover:underline">
          Dados da escola
        </Link>{" "}
        e entram nas respostas do assistente.
      </p>

      <Suspense fallback={<div className="skeleton h-48 w-full rounded-card" />}>
        <Manager />
      </Suspense>

      <Panel
        className="mt-6"
        title="API de ingestão"
        description={`POST /api/v1/{conjunto}, com o cabeçalho Authorization: Bearer e o corpo { "registros": [ ... ] }. Até ${MAX_BATCH.toLocaleString("pt-BR")} registros por chamada.`}
        footnote="Reenviar um registro com o mesmo id atualiza o que já existe. A resposta diz quantos foram gravados e lista os rejeitados, com o motivo de cada um."
      >
        <div className="flex flex-col gap-3">
          {(Object.keys(FIELDS) as Dataset[]).map((dataset) => (
            <details key={dataset} className="group rounded-control border border-line open:bg-paper">
              <summary className="flex cursor-pointer items-center gap-3 px-4 py-3">
                <code className="rounded bg-sunken px-2 py-0.5 font-mono text-sm text-ink">/api/v1/{dataset}</code>
                <span className="font-medium text-ink">{DATASET_INFO[dataset].title}</span>
                <span className="hidden flex-1 truncate text-sm text-ink-2 sm:block">{DATASET_INFO[dataset].text}</span>
              </summary>
              <div className="overflow-x-auto px-4 pb-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-ink-2">
                      <th scope="col" className="py-2 font-medium">Campo</th>
                      <th scope="col" className="py-2 pl-4 font-medium">Obrigatório</th>
                      <th scope="col" className="py-2 pl-4 font-medium">O que enviar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FIELDS[dataset].map((field) => (
                      <tr key={field.name} className="border-b border-line last:border-0">
                        <th scope="row" className="py-2 text-left font-mono font-normal text-ink">{field.name}</th>
                        <td className="py-2 pl-4 text-ink-2">{field.required ? "Sim" : "Não"}</td>
                        <td className="py-2 pl-4 text-ink-2">{field.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </div>
      </Panel>

      <Panel className="mt-6" title="O que não entra">
        <p className="max-w-2xl text-ink-2">
          Nome, CPF, telefone, e-mail e endereço de alunos e responsáveis. Só os campos listados acima são gravados; qualquer outro que o sistema enviar é descartado na entrada. Cada pessoa é só o id do seu sistema.
        </p>
      </Panel>
    </>
  );
}
