import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Ask } from "@/components/escola/ask";
import { KpiStrip } from "@/components/market/kpi-strip";
import { MarketPageSkeleton, PageHeader } from "@/components/market/market-ui";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getSchoolData } from "@/lib/data/integrations";
import { formatBrl, formatNumber, formatPercent, formatRelative } from "@/lib/format";
import { ETAPA_LABEL, TURNO_LABEL, hasData, headline } from "@/lib/integracoes/summary";

export const metadata: Metadata = { title: "Dados da escola" };

const cell = "py-2.5 pl-4 text-right text-ink";
const head = "py-3 pl-4 text-right font-medium";

function month(value: string): string {
  const [year, m] = value.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1, 15)).toLocaleDateString("pt-BR", { month: "short", year: "numeric", timeZone: "UTC" }).replace(".", "");
}

async function Data() {
  const data = await getSchoolData();
  if (!hasData(data)) {
    return (
      <>
        <PageHeader title="Dados da escola" headline="Os números do seu sistema, aqui" />
        <EmptyState title="Nenhum sistema enviou dados ainda" action={<Link href="/integracoes" className={buttonClass("primary")}>Ligar um sistema</Link>}>
          Ligue o sistema acadêmico, o CRM ou o financeiro. Matrículas, turmas, interessados e mensalidades passam a aparecer aqui e nas respostas do assistente.
        </EmptyState>
      </>
    );
  }

  const top = headline(data);
  const now = new Date();

  return (
    <>
      <PageHeader title="Dados da escola" headline={top.active !== undefined ? `${formatNumber(top.active)} matrículas ativas em ${data.ano_letivo}` : "Os números do seu sistema"}>
        <p className="text-sm text-ink-3">{data.atualizado_em ? `Último envio ${formatRelative(data.atualizado_em, now)}` : null}</p>
      </PageHeader>

      <KpiStrip
        items={[
          {
            label: `Matrículas ativas, ${data.ano_letivo ?? "ano letivo"}`,
            value: top.active !== undefined ? formatNumber(top.active) : "—",
            detail: top.left !== undefined ? `${formatNumber(top.left)} saídas no ano` : "sem matrículas enviadas",
          },
          {
            label: "Ocupação das turmas",
            value: top.occupancy !== undefined ? formatPercent(top.occupancy) : "—",
            detail: top.seats ? `${formatNumber(top.seats)} vagas nas turmas com capacidade` : "envie as turmas com as vagas",
          },
          {
            label: "Interessados, 12 meses",
            value: top.leads ? formatNumber(top.leads) : "—",
            detail: top.conversion !== undefined ? `${formatPercent(top.conversion)} matricularam` : "sem funil enviado",
          },
          {
            label: top.lastMonth ? `Em atraso, ${month(top.lastMonth.competencia)}` : "Em atraso",
            value: top.lastMonth ? formatBrl(Number(top.lastMonth.em_atraso ?? 0)) : "—",
            detail: top.overdueShare !== undefined ? `${formatPercent(top.overdueShare)} do faturado` : "sem cobranças enviadas",
          },
        ]}
      />

      <p className="mt-4">
        <Ask q="Olhando os dados do meu sistema, qual é o problema mais urgente e o que eu faço primeiro?">Perguntar ao assistente sobre estes dados</Ask>
      </p>

      {data.turmas.length ? (
        <section aria-labelledby="dados-turmas" className="card mt-6">
          <h2 id="dados-turmas" className="px-5 pt-5 font-semibold text-ink">
            Turmas, da mais vazia para a mais cheia
          </h2>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink-2">
                  <th scope="col" className="py-3 pl-5 font-medium">Turma</th>
                  <th scope="col" className="py-3 pl-4 font-medium">Etapa e turno</th>
                  <th scope="col" className="py-3 pl-4 font-medium" colSpan={2}>Ocupação</th>
                  <th scope="col" className={head}>Ativas</th>
                  <th scope="col" className={`${head} pr-5`}>Vagas</th>
                </tr>
              </thead>
              <tbody>
                {data.turmas.map((row, index) => (
                  <tr key={`${row.nome}-${index}`} className="border-b border-line last:border-0 hover:bg-paper">
                    <th scope="row" className="py-2.5 pl-5 text-left font-medium text-ink">{row.nome || row.serie || "Turma"}</th>
                    <td className="py-2.5 pl-4 text-ink-2">{[ETAPA_LABEL[row.etapa] ?? row.etapa, TURNO_LABEL[row.turno] ?? row.turno].filter(Boolean).join(", ")}</td>
                    <td className="w-[30%] py-2.5 pl-4">
                      <span className="block h-3 rounded-r-[4px] bg-sunken">
                        <span className="block h-full rounded-r-[4px] bg-series-1" style={{ width: `${Math.min(row.ocupacao ?? 0, 100)}%` }} />
                      </span>
                    </td>
                    <td className="w-16 py-2.5 pl-3 text-right font-medium text-ink">{row.ocupacao != null ? formatPercent(Number(row.ocupacao)) : "—"}</td>
                    <td className={cell}>{formatNumber(row.ativas)}</td>
                    <td className={`${cell} pr-5`}>{row.vagas ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <div className="mt-6 grid items-start gap-6 *:min-w-0 xl:grid-cols-2">
        {data.funil_por_origem.length ? (
          <section aria-labelledby="dados-funil" className="card min-w-0">
            <h2 id="dados-funil" className="px-5 pt-5 font-semibold text-ink">
              De onde vêm os interessados
            </h2>
            <p className="px-5 text-sm text-ink-2">Últimos 12 meses.</p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-ink-2">
                    <th scope="col" className="py-3 pl-5 font-medium">Origem</th>
                    <th scope="col" className={head}>Interessados</th>
                    <th scope="col" className={head}>Visitaram</th>
                    <th scope="col" className={`${head} pr-5`}>Matricularam</th>
                  </tr>
                </thead>
                <tbody>
                  {data.funil_por_origem.map((row) => (
                    <tr key={row.origem} className="border-b border-line last:border-0">
                      <th scope="row" className="py-2.5 pl-5 text-left font-medium text-ink">{row.origem}</th>
                      <td className={cell}>{formatNumber(row.total)}</td>
                      <td className={cell}>{formatNumber(row.visitaram)}</td>
                      <td className={`${cell} pr-5 font-medium`}>
                        {formatNumber(row.matriculados)}
                        <span className="ml-2 font-normal text-ink-3">{row.total ? formatPercent((row.matriculados / row.total) * 100, 0) : ""}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {data.financeiro_por_mes.length ? (
          <section aria-labelledby="dados-financeiro" className="card min-w-0">
            <h2 id="dados-financeiro" className="px-5 pt-5 font-semibold text-ink">
              Mensalidades por competência
            </h2>
            <p className="px-5 text-sm text-ink-2">Faturado já com o desconto.</p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-ink-2">
                    <th scope="col" className="py-3 pl-5 font-medium">Mês</th>
                    <th scope="col" className={head}>Faturado</th>
                    <th scope="col" className={head}>Recebido</th>
                    <th scope="col" className={`${head} pr-5`}>Em atraso</th>
                  </tr>
                </thead>
                <tbody>
                  {data.financeiro_por_mes.map((row) => (
                    <tr key={row.competencia} className="border-b border-line last:border-0">
                      <th scope="row" className="py-2.5 pl-5 text-left font-medium text-ink">{month(row.competencia)}</th>
                      <td className={cell}>{formatBrl(Number(row.faturado ?? 0))}</td>
                      <td className={cell}>{formatBrl(Number(row.recebido ?? 0))}</td>
                      <td className={`${cell} pr-5 font-medium`}>{formatBrl(Number(row.em_atraso ?? 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}

export default function SchoolDataPage() {
  return (
    <Suspense fallback={<MarketPageSkeleton title="Dados da escola" />}>
      <Data />
    </Suspense>
  );
}
