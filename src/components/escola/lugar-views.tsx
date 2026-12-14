// As leituras do lugar que vão além de idade e matrícula: concorrentes, quem
// vai chegar e reajuste. Como nas outras telas, aqui nada decide regra: as
// contas estão em src/lib/escola.

import Link from "next/link";

import { ChartCard } from "@/components/charts/chart-card";
import { KpiStrip, type Kpi } from "@/components/market/kpi-strip";
import { PageHeader, Panel } from "@/components/market/market-ui";
import { buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { linkSchool, unlinkSchool } from "@/lib/actions/school";
import { cn } from "@/lib/cn";
import type { CompetitionView } from "@/lib/data/lugar";
import type { School } from "@/lib/data/school";
import type { Chegada, EntradaId } from "@/lib/escola/chegada";
import { CORES_REDE, ehPrivada, etapasLabel, manchete, RAIOS, redeLabel, type Escola, type Vizinha } from "@/lib/escola/concorrencia";
import { mesPorExtenso, type Reajuste } from "@/lib/escola/reajuste";
import { formatNumber, formatPercent } from "@/lib/format";

import { Ask } from "./ask";
import { LugarTabs } from "./lugar-tabs";
import { NeighbourRadar } from "./neighbour-radar";

const linkClass = "font-medium text-brand-strong underline-offset-4 hover:underline";

function Lede({ children }: { children: React.ReactNode }) {
  return <p className="-mt-2 mb-6 max-w-2xl text-ink-2">{children}</p>;
}

function Callout({ children }: { children: React.ReactNode }) {
  return <p className="mb-6 rounded-control border border-line-strong bg-surface px-4 py-3 text-sm text-ink-2">{children}</p>;
}

const kmLabel = (value: number) => `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
// O sinal de menos tipográfico, como nas variações do Mercado.
const menos = (texto: string) => texto.replace("-", "−");
const pontos = (value: number | null) =>
  value === null ? "sem dado" : `${menos(value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }))}%`;
const sinal = (value: number) => `${value > 0 ? "+" : ""}${menos((value * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }))}%`;

// ---------------------------------------------------------------------------
// Concorrentes
// ---------------------------------------------------------------------------

function PorEtapa({ escola }: { escola: Escola }) {
  const linhas = [
    ["Creche", escola.cre],
    ["Pré-escola", escola.pre],
    ["Anos iniciais", escola.ai],
    ["Anos finais", escola.af],
    ["Ensino médio", escola.med],
    ["Profissional", escola.prof],
    ["EJA", escola.eja],
  ].filter(([, valor]) => Number(valor) > 0) as [string, number][];
  return (
    <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
      {linhas.map(([label, valor]) => (
        <div key={label}>
          <dt className="text-ink-2">{label}</dt>
          <dd className="font-semibold text-ink">{formatNumber(valor)}</dd>
        </div>
      ))}
      <div>
        <dt className="text-ink-2">Total</dt>
        <dd className="font-semibold text-ink">{formatNumber(escola.mat)}</dd>
      </div>
    </dl>
  );
}

function SuaEscola({ view, ano }: { view: Extract<CompetitionView, { status: "ok" }>; ano: number }) {
  const { ligada, candidatas, municipio } = view;
  if (ligada) {
    return (
      <Panel title="Sua escola no Censo Escolar" description={`Matrículas declaradas ao INEP em ${ano}.`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-serif text-xl leading-snug font-medium text-ink wrap-anywhere">{ligada.nome}</p>
            <p className="mt-1 text-sm text-ink-2">
              {redeLabel(ligada)} · código INEP {ligada.id}
            </p>
          </div>
          <form action={unlinkSchool}>
            <button type="submit" className={buttonClass("secondary")}>
              Trocar de escola
            </button>
          </form>
        </div>
        <PorEtapa escola={ligada} />
        {ligada.lat === null ? (
          <p className="mt-4 text-sm text-ink-2">O INEP não tem a localização desta escola. Sem ela não há raio: a leitura abaixo é da cidade inteira.</p>
        ) : null}
      </Panel>
    );
  }
  return (
    <Panel
      title="Qual é a sua escola no Censo Escolar?"
      description={`Aponte a sua escola para ver quem está perto dela e a matrícula oficial que o INEP registra. Sem isso, a leitura abaixo é de ${municipio.nome} inteira.`}
    >
      {view.ligacaoAntiga ? <p className="mb-4 text-sm text-ink-2">A escola que estava ligada à ficha é de outra cidade. Aponte de novo.</p> : null}
      {candidatas.length > 0 ? (
        <ul className="mb-5 divide-y divide-line">
          {candidatas.map((escola) => (
            <li key={escola.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0">
              <div className="min-w-0">
                <p className="font-medium text-ink wrap-anywhere">{escola.nome}</p>
                <p className="text-sm text-ink-2">
                  {redeLabel(escola)} · {formatNumber(escola.mat)} alunos
                </p>
              </div>
              <form action={linkSchool}>
                <input type="hidden" name="code" value={escola.id} />
                <SubmitButton>É esta</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-5 text-sm text-ink-2">
          {view.busca ? `Nenhuma escola de ${municipio.nome} com “${view.busca}” no nome.` : `Não achei em ${municipio.nome} uma escola com o nome da ficha.`} O censo usa o nome do cadastro oficial, que pode ser diferente do nome fantasia.
        </p>
      )}
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <Field label="Buscar pelo nome no cadastro do INEP" name="escola" defaultValue={view.busca} placeholder="Ex.: Santa Maria" />
        </div>
        <button type="submit" className={buttonClass("secondary", "h-11")}>
          Buscar escola
        </button>
      </form>
    </Panel>
  );
}

function ListaDeEscolas({ itens, comDistancia }: { itens: Vizinha[]; comDistancia: boolean }) {
  const maior = Math.max(...itens.map((item) => item.alunos), 1);
  return (
    <ol className="divide-y divide-line">
      {itens.map((item) => (
        <li key={item.escola.id} className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-x-4 gap-y-1.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_4.5rem]">
          <div className="min-w-0">
            <p className="font-medium text-ink wrap-anywhere">{item.escola.nome}</p>
            <p className="text-sm text-ink-2">
              {redeLabel(item.escola)}
              {comDistancia && item.km !== null ? ` · ${kmLabel(item.km)}` : ""}
            </p>
          </div>
          <span className="order-last col-span-2 h-2.5 rounded-r-[4px] bg-sunken sm:order-none sm:col-span-1">
            <span
              className="block h-full rounded-r-[4px]"
              style={{ width: `${Math.max((item.alunos / maior) * 100, 1)}%`, background: ehPrivada(item.escola) ? CORES_REDE.privada : CORES_REDE.publica }}
            />
          </span>
          <span className="text-right font-semibold text-ink">{formatNumber(item.alunos)}</span>
        </li>
      ))}
    </ol>
  );
}

const LEGENDA = [
  { label: "Rede pública", color: CORES_REDE.publica },
  { label: "Rede privada", color: CORES_REDE.privada },
];

function Legenda() {
  return (
    <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
      {LEGENDA.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-full" style={{ background: item.color }} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export function ConcorrentesView({ school, view, raio, ano }: { school: School; view: CompetitionView; raio: number; ano: number }) {
  if (view.status !== "ok") {
    return (
      <>
        <PageHeader title="Lugar" headline={view.status === "sem-etapa" ? "O Censo Escolar não cobre o ensino superior." : "A cidade da ficha não bateu com a base."} />
        <LugarTabs />
        <Callout>
          {view.status === "sem-etapa" ? (
            <>A lista de concorrentes vem do Censo Escolar, que só registra a educação básica e a profissional. As outras leituras do lugar continuam valendo.</>
          ) : (
            <>
              Não achei “{school.profile.city || "a cidade"}” em {school.place.uf || "a UF"}, então não há escolas para listar.{" "}
              <Link href="/instituicao" className={linkClass}>
                Ajustar a ficha
              </Link>
            </>
          )}
        </Callout>
      </>
    );
  }

  const { leitura, municipio } = view;
  const etapa = etapasLabel(leitura.etapas);
  const noRaio = leitura.escopo === "raio";
  const onde = noRaio ? `a até ${leitura.raioKm} km` : `em ${municipio.nome}`;
  const total = leitura.publicas.alunos + leitura.privadas.alunos;
  const maiores = [...leitura.vizinhas].sort((a, b) => b.alunos - a.alunos).slice(0, 10);
  const propriaPrivada = leitura.propria ? ehPrivada(leitura.propria.escola) : school.profile.dependence !== "publica";

  const kpis: Kpi[] = [
    { label: `Escolas com ${etapa}`, value: formatNumber(leitura.publicas.escolas + leitura.privadas.escolas), detail: leitura.propria ? `${onde}, com a sua` : onde },
    { label: "Alunos em escolas privadas", value: formatNumber(leitura.privadas.alunos), detail: `${formatNumber(leitura.privadas.escolas)} escolas` },
    { label: "Alunos em escolas públicas", value: formatNumber(leitura.publicas.alunos), detail: `${formatNumber(leitura.publicas.escolas)} escolas` },
    leitura.propria && leitura.fatia !== null
      ? {
          label: `Sua parte entre as ${propriaPrivada ? "privadas" : "públicas"}`,
          value: formatPercent(leitura.fatia * 100),
          detail: `${leitura.posicao}ª maior em alunos, ${onde}`,
        }
      : { label: "Parte da rede privada", value: total > 0 ? formatPercent((leitura.privadas.alunos / total) * 100) : "sem dado", detail: `dos alunos de ${etapa}, ${onde}` },
  ];

  const tabela = {
    columns: noRaio ? ["Escola", "Rede", "Alunos na etapa", "Distância"] : ["Escola", "Rede", "Alunos na etapa"],
    rows: leitura.vizinhas.slice(0, 300).map((item) => [
      item.escola.nome,
      redeLabel(item.escola),
      formatNumber(item.alunos),
      ...(noRaio && item.km !== null ? [kmLabel(item.km)] : []),
    ]),
  };
  const fonte = `INEP, microdados do Censo Escolar ${ano}${noRaio ? " e Catálogo de Escolas (coordenadas). Distância em linha reta" : ""}.`;

  return (
    <>
      <PageHeader title="Lugar" headline={manchete(leitura, municipio.nome)} />
      <LugarTabs />
      <Lede>
        As escolas que disputam o mesmo aluno, com a matrícula que cada uma declarou no Censo Escolar de {ano}. A conta olha só {etapa}, que é o que está na ficha.
      </Lede>

      <SuaEscola view={view} ano={ano} />

      {view.ligada && view.ligada.lat !== null ? (
        <nav aria-label="Raio da leitura" className="mt-6 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-2">Raio:</span>
          {RAIOS.map((opcao) => (
            <Link
              key={opcao}
              href={`/lugar/concorrentes?raio=${opcao}`}
              aria-current={opcao === raio ? "true" : undefined}
              className={cn(
                "flex h-9 items-center rounded-control border px-3 font-medium",
                opcao === raio ? "border-brand bg-brand-soft text-brand-strong" : "border-line-strong bg-surface text-ink-2 hover:text-ink",
              )}
            >
              {opcao} km
            </Link>
          ))}
        </nav>
      ) : null}

      <div className="mt-6">
        <KpiStrip items={kpis} />
      </div>

      {noRaio && leitura.vizinhas.length > 0 ? (
        <ChartCard
          className="mt-6"
          title={`Quem está a até ${leitura.raioKm} km`}
          description={`Cada ponto é uma escola com ${etapa}, na posição real em relação à sua.`}
          legend={LEGENDA}
          table={tabela}
          footnote={fonte}
        >
          <NeighbourRadar
            raioKm={leitura.raioKm ?? raio}
            points={leitura.vizinhas.map((item) => ({
              id: item.escola.id,
              nome: item.escola.nome,
              rede: redeLabel(item.escola),
              privada: ehPrivada(item.escola),
              alunos: item.alunos,
              km: item.km ?? 0,
              x: item.x ?? 0,
              y: item.y ?? 0,
            }))}
          />
        </ChartCard>
      ) : null}

      {maiores.length > 0 ? (
        <Panel
          className="mt-6"
          title={`As maiores em ${etapa}, ${onde}`}
          description={leitura.vizinhas.length > maiores.length ? `As ${maiores.length} com mais alunos, de ${formatNumber(leitura.vizinhas.length)} escolas.` : undefined}
          footnote={noRaio ? undefined : fonte}
        >
          <Legenda />
          <ListaDeEscolas itens={maiores} comDistancia={noRaio} />
        </Panel>
      ) : null}

      {noRaio && (leitura.semCoordenada > 0 || view.cobertura !== null) ? (
        <p className="mt-4 max-w-3xl text-sm text-ink-3">
          {leitura.semCoordenada > 0
            ? `${formatNumber(leitura.semCoordenada)} ${leitura.semCoordenada === 1 ? "escola" : "escolas"} de ${municipio.nome} com ${etapa} não ${leitura.semCoordenada === 1 ? "tem" : "têm"} coordenada no INEP e ${leitura.semCoordenada === 1 ? "fica" : "ficam"} fora de qualquer raio. `
            : ""}
          {view.cobertura !== null ? `O INEP localiza ${formatPercent(view.cobertura * 100, 0)} das escolas de ${municipio.uf}. Escolas de outro estado não entram no raio.` : ""}
        </p>
      ) : null}

      <p className="mt-6">
        <Ask q={`Olhe as escolas com ${etapa} ${noRaio ? `a até ${leitura.raioKm} km da minha` : `em ${municipio.nome}`}. Quem disputa aluno comigo e o que isso muda na minha captação?`}>
          Perguntar ao analista sobre estes concorrentes
        </Ask>
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------
// Quem vai chegar
// ---------------------------------------------------------------------------

const CHEGA: Record<EntradaId, string> = {
  infantil: "chega à pré-escola",
  fundamental: "chega ao 1º ano",
  fundamental2: "chega ao 6º ano",
  medio: "chega ao ensino médio",
};

function mancheteChegada(dados: Chegada, foco: EntradaId, cidade: string) {
  const entrada = dados.entradas.find((item) => item.id === foco) ?? dados.entradas[0];
  if (!entrada) return `${cidade}: os nascimentos de cada ano são a turma de entrada de anos depois.`;
  const primeira = entrada.turmas[0];
  const ultima = entrada.turmas[entrada.turmas.length - 1];
  const delta = ultima.nascidos / primeira.nascidos - 1;
  const quanto =
    Math.abs(delta) < 0.02
      ? "tem quase o mesmo tamanho da"
      : `é ${Math.abs(delta * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% ${delta < 0 ? "menor" : "maior"} que a`;
  return `Em ${cidade}, a geração que ${CHEGA[entrada.id]} em ${ultima.entrada} ${quanto} de ${primeira.entrada}.`;
}

export function ChegadaView({ school, dados, foco, fonte }: { school: School; dados: Chegada | null; foco: EntradaId; fonte: string }) {
  const cidade = school.place.cityLabel;
  if (!dados) {
    return (
      <>
        <PageHeader title="Lugar" headline="Sem a cidade da ficha não há nascimentos para ler." />
        <LugarTabs />
        <Callout>
          O Registro Civil é lido por município.{" "}
          <Link href="/instituicao" className={linkClass}>
            Ajustar a ficha
          </Link>
        </Callout>
      </>
    );
  }
  const maior = Math.max(...dados.serie.map((ponto) => ponto.nascidos), 1);
  const entradas = [...dados.entradas].sort((a, b) => Number(b.id === foco) - Number(a.id === foco));
  return (
    <>
      <PageHeader title="Lugar" headline={mancheteChegada(dados, foco, cidade)} />
      <LugarTabs />
      <Lede>
        Os bebês registrados em {cidade} a cada ano são a turma de entrada de alguns anos depois. A conta mostra o tamanho da geração; mudança de cidade e a divisão entre rede pública e privada ficam de fora.
      </Lede>

      <Panel
        title="Nascimentos por ano"
        description={dados.variacaoSerie === null ? undefined : `De ${dados.serie[0].ano} a ${dados.serie[dados.serie.length - 1].ano}: ${sinal(dados.variacaoSerie)}.`}
        footnote={`${fonte}.`}
      >
        <ol className="flex flex-col gap-2.5 text-sm">
          {dados.serie.map((ponto) => (
            <li key={ponto.ano} className="grid grid-cols-[3rem_minmax(0,1fr)_4.5rem] items-center gap-3">
              <span className="text-ink-2">{ponto.ano}</span>
              <span className="h-3 rounded-r-[4px] bg-sunken">
                <span className="block h-full rounded-r-[4px] bg-series-1" style={{ width: `${(ponto.nascidos / maior) * 100}%` }} />
              </span>
              <span className="text-right font-medium text-ink">{formatNumber(ponto.nascidos)}</span>
            </li>
          ))}
        </ol>
      </Panel>

      {entradas.map((entrada) => (
        <Panel
          key={entrada.id}
          className="mt-6"
          title={`${entrada.label}: as próximas turmas`}
          description={`Quem entra com ${entrada.idade} anos nasceu ${entrada.idade} anos antes. A diferença é contra a geração de ${entrada.turmas[0].entrada}.`}
        >
          <div className="scroll-strip">
            <table className="w-full min-w-[26rem] text-sm">
              <thead>
                <tr className="text-left text-ink-2">
                  <th scope="col" className="pb-2 font-medium">Entra em</th>
                  <th scope="col" className="pb-2 font-medium">Nasceu em</th>
                  <th scope="col" className="pb-2 text-right font-medium">Nascidos</th>
                  <th scope="col" className="pb-2 text-right font-medium">Diferença</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {entrada.turmas.map((turma) => (
                  <tr key={turma.entrada}>
                    <th scope="row" className="py-2 text-left font-medium text-ink">{turma.entrada}</th>
                    <td className="py-2 text-ink-2">{turma.nascimento}</td>
                    <td className="py-2 text-right font-medium text-ink">{formatNumber(turma.nascidos)}</td>
                    <td className="py-2 text-right text-ink-2">{turma.variacao === null ? "referência" : sinal(turma.variacao)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ))}

      <p className="mt-6">
        <Ask q={`Os nascimentos em ${cidade} mudaram nos últimos anos. O que isso significa para as minhas turmas de entrada e quando eu sinto o efeito?`}>
          Perguntar ao analista o que isso muda nas turmas
        </Ask>
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------
// Reajuste
// ---------------------------------------------------------------------------

export function ReajusteView({ school, dados, fonte }: { school: School; dados: Reajuste; fonte: string }) {
  const foco = dados.itens.find((item) => item.daFicha && item.acum12 !== null) ?? null;
  const ate = mesPorExtenso(dados.mes);
  const headline = foco
    ? `Em 12 meses até ${ate}, a mensalidade ${foco.de} ${(foco.acum12 ?? 0) < 0 ? "caiu" : "subiu"} ${pontos(Math.abs(foco.acum12 ?? 0))} ${dados.onde}. A inflação foi de ${pontos(dados.inflacao)}.`
    : `Em 12 meses até ${ate}, a inflação ${dados.onde} foi de ${pontos(dados.inflacao)}.`;
  const maior = Math.max(...dados.itens.map((item) => Math.max(item.acum12 ?? 0, item.brasil ?? 0)), 1);
  const kpis: Kpi[] = [
    ...(foco ? [{ label: `${foco.label}, 12 meses`, value: pontos(foco.acum12), detail: dados.area }] : []),
    { label: "Inflação geral, 12 meses", value: pontos(dados.inflacao), detail: dados.area },
    ...(foco && foco.acum12 !== null && dados.inflacao !== null
      ? [{ label: "Acima da inflação", value: `${(foco.acum12 - dados.inflacao).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} p.p.`, detail: "diferença em pontos percentuais" }]
      : []),
    ...(foco && dados.fevereiro ? [{ label: `Reajuste de ${mesPorExtenso(dados.fevereiro)}`, value: pontos(foco.fevereiro), detail: "o mês em que a mensalidade muda" }] : []),
  ];
  return (
    <>
      <PageHeader title="Lugar" headline={headline} />
      <LugarTabs />
      <Lede>
        O IBGE acompanha todo mês quanto as famílias pagam de mensalidade, por etapa. É a régua para comparar o seu reajuste com o que as outras escolas da região praticaram.
      </Lede>
      {dados.nacional ? (
        <Callout>O IBGE só pesquisa preços em 16 áreas do país, e {school.place.stateName || "o estado da ficha"} não está entre elas. A referência abaixo é o Brasil.</Callout>
      ) : null}

      <KpiStrip items={kpis} />

      <Panel
        className="mt-6"
        title="Alta da mensalidade em 12 meses, por etapa"
        description={dados.nacional ? "Brasil." : `${dados.area}, com o Brasil ao lado.`}
        footnote={`${fonte}, até ${ate}. É a variação do preço das mensalidades que o IBGE pesquisa; índice oficial de reajuste não existe.`}
      >
        <div className="scroll-strip">
          <table className="w-full min-w-[30rem] text-sm">
            <thead>
              <tr className="text-left text-ink-2">
                <th scope="col" className="pb-2 font-medium">Etapa</th>
                <th scope="col" className="pb-2 font-medium" aria-hidden />
                <th scope="col" className="pb-2 text-right font-medium">{dados.nacional ? "Brasil" : "Na região"}</th>
                {dados.nacional ? null : <th scope="col" className="pb-2 text-right font-medium">Brasil</th>}
                {dados.fevereiro ? <th scope="col" className="pb-2 text-right font-medium">Fev. {dados.fevereiro.slice(0, 4)}</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {dados.itens.map((item) => (
                <tr key={item.id}>
                  <th scope="row" className={cn("py-2.5 pr-3 text-left", item.daFicha ? "font-semibold text-ink" : "font-medium text-ink")}>
                    {item.label}
                    {item.daFicha ? <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand-strong">sua etapa</span> : null}
                  </th>
                  <td className="w-[30%] py-2.5 pr-3" aria-hidden>
                    <span className="block h-2.5 rounded-r-[4px] bg-sunken">
                      <span className="block h-full rounded-r-[4px] bg-series-1" style={{ width: `${Math.max(((item.acum12 ?? 0) / maior) * 100, 0)}%` }} />
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-semibold text-ink">{pontos(item.acum12)}</td>
                  {dados.nacional ? null : <td className="py-2.5 text-right text-ink-2">{pontos(item.brasil)}</td>}
                  {dados.fevereiro ? <td className="py-2.5 text-right text-ink-2">{pontos(item.fevereiro)}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <p className="mt-6">
        <Ask q={`${foco ? `A mensalidade ${foco.de} variou ${pontos(foco.acum12)} em 12 meses ${dados.onde}, e a inflação foi de ${pontos(dados.inflacao)}.` : `A inflação ${dados.onde} foi de ${pontos(dados.inflacao)} em 12 meses.`} Como eu uso isso para decidir o meu reajuste?`}>
          Perguntar ao analista como usar isso no meu reajuste
        </Ask>
      </p>
    </>
  );
}
