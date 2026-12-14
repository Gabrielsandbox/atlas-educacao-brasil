import { Link } from "@tanstack/react-router";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { seriesSuperior } from "@/lib/atlas-data";
import { Plans } from "@/components/site/plans";
import { SiteHeader } from "@/components/site/site-header";

const nav = ["Panorama", "Básica", "Superior", "Profissional", "Qualidade", "Território"];

const trend = seriesSuperior.map((row) => ({
  ano: row.ano,
  total: Math.round(row.total / 100_000) / 10,
}));

export function Landing() {
  return (
    <div className="min-h-screen bg-bg text-fg">
      <SiteHeader />
      <main>
        <section className="px-4 pb-6 pt-16 text-center md:pt-24">
          <div className="enter">
            <p className="mx-auto inline-flex items-center rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
              Censo escolar e superior · corte 2025
            </p>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
              O mercado de educação, no mesmo lugar.
            </h1>
          </div>
          <p className="enter delay-1 mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted md:text-lg">
            Matrícula, qualidade e financiamento a partir do INEP, do MEC e do FNDE. Para quem decide dentro de uma escola, uma rede ou uma mantenedora.
          </p>
          <div className="enter delay-2 mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/login"
              search={{ modo: "criar" }}
              className="inline-flex min-h-11 items-center rounded-full bg-fg px-5 text-sm font-medium text-bg"
            >
              Criar conta
            </Link>
            <Link
              to="/planos"
              className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm text-fg"
            >
              Ver planos
            </Link>
          </div>
        </section>

        <section className="enter-fade delay-3 px-4 pb-8">
          <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-line bg-surface">
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <span className="size-2 rounded-full bg-line" />
              <span className="size-2 rounded-full bg-line" />
              <span className="size-2 rounded-full bg-line" />
              <p className="ml-2 font-mono text-xs text-faint">atlas / panorama</p>
            </div>
            <div className="grid md:grid-cols-[11rem_1fr]">
              <aside className="hidden border-r border-line p-3 md:block">
                {nav.map((item, index) => (
                  <p
                    key={item}
                    className={
                      "rounded-md px-3 py-2 text-sm " +
                      (index === 0 ? "bg-raised text-fg" : "text-faint")
                    }
                  >
                    {item}
                  </p>
                ))}
              </aside>
              <div className="p-4 md:p-6">
                <div className="grid grid-cols-3 gap-3">
                  <Stat label="Básica" value="46,0 mi" note="−2,3%" />
                  <Stat label="Superior" value="10,6 mi" note="+4%" />
                  <Stat label="EaD" value="51,3%" note="do superior" />
                </div>
                <div className="mt-4 h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trend} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                      <XAxis dataKey="ano" tick={{ fill: "var(--color-faint)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis hide domain={[7, 12]} />
                      <Tooltip
                        contentStyle={{
                          background: "var(--color-bg)",
                          border: "1px solid var(--color-line)",
                          borderRadius: 8,
                          color: "var(--color-fg)",
                          fontSize: 12,
                        }}
                        formatter={(value) => [`${value} mi`, "Superior"]}
                      />
                      <Area dataKey="total" stroke="var(--color-accent)" fill="var(--color-accent)" fillOpacity={0.18} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
          <p className="mx-auto mt-4 max-w-5xl text-center font-mono text-xs text-faint">
            INEP · MEC · FNDE
          </p>
        </section>

        <section id="leitura" className="mx-auto max-w-5xl px-4">
          <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
          <Fact title="Sete recortes" text="Básica, superior, profissional, IDEB, FUNDEB e o mapa por UF." />
          <Fact title="Fonte em cada número" text="O que é ordem de grandeza não aparece como se fosse a sinopse fechada." />
          <Fact title="Conta da instituição" text="No cadastro pedimos o segmento. Escola informa a etapa de ensino." />
          </div>
        </section>

        <Plans />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 text-xs text-faint">
          <p>Atlas Educação</p>
          <p>Dados oficiais agregados</p>
        </div>
      </footer>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-lg border border-line bg-bg px-3 py-3">
      <p className="text-xs text-faint">{label}</p>
      <p className="mt-1 font-mono text-lg tabular-nums md:text-2xl">{value}</p>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </div>
  );
}

function Fact({ title, text }: { title: string; text: string }) {
  return (
    <div className="bg-bg p-6">
      <h2 className="text-base font-medium">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
    </div>
  );
}
