import Link from "next/link";

import { requireSchool } from "@/lib/data/school";
import { compact, int } from "@/lib/escola/atlas-data";
import { cite } from "@/lib/escola/fontes";
import { formatPercent } from "@/lib/format";

import { KpiStrip } from "../kpi-strip";
import { PageHeader, Panel } from "../market-ui";

/** A escola da ficha ao lado do censo do município dela. */
export async function Escola() {
  const { profile, municipio } = await requireSchool();
  const enrollment = Number(profile.enrollment.replace(/\D/g, "")) || 0;
  const share = enrollment && municipio?.mat ? (enrollment / municipio.mat) * 100 : undefined;

  return (
    <>
      <PageHeader title="Minha escola" headline={profile.institutionName}>
        <Link href="/instituicao" className="text-sm font-medium text-brand-strong underline-offset-4 hover:underline">
          Completar a ficha
        </Link>
      </PageHeader>

      <KpiStrip
        items={[
          { label: "Matrículas da escola", value: enrollment ? int(enrollment) : "—", detail: enrollment ? "informado na ficha" : "falta na ficha" },
          { label: "Mensalidade", value: profile.tuition || "—", detail: profile.tuition ? "informado na ficha" : "falta na ficha" },
          { label: "Ocupação", value: profile.occupancy || "—", detail: profile.occupancy ? "informado na ficha" : "falta na ficha" },
          {
            label: "A escola no município",
            value: share !== undefined ? formatPercent(share) : "—",
            detail: share !== undefined ? "das matrículas da cidade" : municipio ? "falta a matrícula na ficha" : "falta a cidade na ficha",
          },
        ]}
      />

      {municipio ? (
        <>
          <div className="mt-6">
            <KpiStrip
              items={[
                { label: `Matrículas em ${municipio.nome}`, value: int(municipio.mat), detail: `${int(municipio.esc)} escolas` },
                { label: "Rede pública", value: int(municipio.pub), detail: formatPercent((municipio.pub / (municipio.mat || 1)) * 100) },
                { label: "Rede privada", value: int(municipio.priv), detail: formatPercent((municipio.priv / (municipio.mat || 1)) * 100) },
                { label: "Tempo integral", value: int(municipio.integral), detail: formatPercent((municipio.integral / (municipio.mat || 1)) * 100) },
              ]}
            />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Panel title="Matrícula por etapa" footnote={cite.censo2024}>
              <dl className="divide-y divide-line">
                {[
                  { label: "Educação infantil", value: municipio.inf },
                  { label: "Fundamental", value: municipio.fund },
                  { label: "Ensino médio", value: municipio.med },
                  { label: "Profissional", value: municipio.prof },
                  { label: "EJA", value: municipio.eja },
                ].map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <dt className="text-ink-2">{row.label}</dt>
                    <dd className="font-semibold text-ink">{int(row.value)}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
            <Panel
              title="Pessoas na idade"
              footnote={`${cite.ibgeMun}. O fundamental oficial é de 6 a 14 anos; a faixa de 5 a 14 inclui um ano a mais. Não é taxa de atendimento.`}
            >
              <dl className="divide-y divide-line">
                {[
                  { label: "0 a 4 anos", value: municipio.p04 ?? 0 },
                  { label: "5 a 14 anos", value: (municipio.p59 ?? 0) + (municipio.p1014 ?? 0) },
                  { label: "15 a 17 anos", value: municipio.p1517 ?? 0 },
                ].map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <dt className="text-ink-2">{row.label}</dt>
                    <dd className="font-semibold text-ink">{compact(row.value)}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          </div>
        </>
      ) : (
        <p className="mt-6 rounded-card border border-dashed border-line-strong bg-surface px-6 py-10 text-center text-ink-2">
          {profile.city
            ? `Não achei “${profile.city}” em ${profile.state} na lista do IBGE. Confira o nome na ficha.`
            : "Informe a cidade na ficha para cruzar a escola com o censo do município."}
        </p>
      )}
    </>
  );
}
