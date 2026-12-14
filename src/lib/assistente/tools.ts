import "server-only";

import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

import { nascimentosDe, nascimentosFonte } from "@/lib/escola/chegada";
import { alunos, buscarEscolas, distanciaKm, ehPrivada, etapasLabel, redeLabel, type Escola, type EtapaId } from "@/lib/escola/concorrencia";
import { escolasDaUf, escolasMeta } from "@/lib/escola/escolas";
import { normalizeMemory, type UserMemory } from "@/lib/escola/memory";
import { ipcaFonte, reajuste } from "@/lib/escola/reajuste";
import { findMunicipio, searchMunicipios, type Municipio } from "@/lib/escola/territorio";
import type { createClient } from "@/lib/supabase/server";

// As consultas que o analista pode fazer no meio de uma resposta. Todas só
// leem, e leem com a sessão de quem pergunta: o RLS limita os dados da escola
// à própria conta. A única que grava é a memória, e ela só muda o dossiê em
// memória; quem grava no banco é o fim da pergunta.

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type ToolContext = {
  supabase: Supabase;
  /** Dossiê do usuário. `guardar_memoria` troca os campos; `dirty` avisa que mudou. */
  memory: UserMemory;
  dirty: boolean;
};

const text = { type: "string" } as const;

/** A ordem é fixa: a lista de ferramentas abre o prompt, e mudar a ordem derruba o cache. */
export const TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "consultar_dados_escola",
    description: `Consulta os dados que o sistema da instituição enviou (turmas, matrículas, interessados e cobranças) e devolve contagens e somas no corte pedido. Use quando a pergunta pedir um corte que o resumo dos dados recebidos não traz: por exemplo inadimplência por turma, interessados por origem em um mês, saídas por mês ou ocupação por série.
Conjuntos, dimensões aceitas em agrupar_por e em filtros, e o que cada um devolve:
- turmas: ano_letivo, etapa, serie, turno, turma. Devolve turmas e vagas.
- matriculas: ano_letivo, etapa, serie, turno, situacao (ativa, cancelada, transferida, concluida, trancada), turma, mes_entrada, mes_saida. Devolve matriculas.
- interessados: etapa, serie, origem, situacao (novo, visita_agendada, visitou, matriculado, perdido), mes, motivo_perda. Devolve interessados, visitaram, matricularam e perdidos.
- cobrancas: mes, situacao (paga, aberta, atrasada, cancelada), etapa, serie, turno, turma. Devolve cobrancas, faturado, recebido, em_atraso e descontos, em reais já com o desconto.
Meses vêm como AAAA-MM. Etapas: creche, pre_escola, fundamental_1, fundamental_2, medio, tecnico, eja, superior. Turnos: manha, tarde, noite, integral.
Os dados não têm nome, documento nem contato: não existe consulta por pessoa. Lista vazia quer dizer que a integração não enviou esse dado.`,
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        conjunto: { type: "string", enum: ["turmas", "matriculas", "interessados", "cobrancas"] },
        agrupar_por: { type: "array", items: text, maxItems: 3, description: "Até três dimensões do conjunto. Vazio devolve o total." },
        filtros: {
          type: "object",
          additionalProperties: text,
          description: 'Igualdade por dimensão, por exemplo {"mes": "2026-11", "situacao": "atrasada"}.',
        },
      },
      required: ["conjunto"],
    },
  },
  {
    name: "consultar_municipio",
    description:
      "Matrícula da educação básica por etapa e por rede (Censo Escolar 2025) e população por faixa de idade (Censo Demográfico 2022) de um município brasileiro. Use para comparar a cidade da escola com uma vizinha, ou quando a pessoa citar outra cidade. Traz também os nascidos vivos por ano (Registro Civil), que mostram o tamanho das turmas de entrada dos próximos anos. A matrícula e a idade da cidade da ficha já estão no recorte local: para ela, consulte só quando precisar dos nascimentos. Se o nome existir em mais de um estado e a UF não vier, devolve as opções.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        cidade: { ...text, description: "Nome do município, com ou sem acento." },
        uf: { ...text, description: "Sigla do estado, por exemplo PE." },
      },
      required: ["cidade"],
    },
  },
  {
    name: "consultar_indicador",
    description:
      "Série histórica de um indicador da base de mercado, para o Brasil ou para um estado. Use quando a pessoa pedir a evolução ano a ano ou o número de um estado que não está no resumo da base. Indicadores: matriculas_basica, escolas_basica, matriculas_superior, ingressantes_superior, ies_superior, matriculas_profissional, profissional_rede_pct, profissional_integrada_medio_pct, ideb, ideb_meta, fundeb_receita, fundeb_valor_aluno_min, fies_matriculas, prouni_matriculas. Nem todo indicador tem corte por estado, e as séries têm anos sem dado.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        indicador: text,
        territorio: { ...text, description: 'BR para o Brasil (padrão) ou a sigla de um estado, por exemplo "SP".' },
      },
      required: ["indicador"],
    },
  },
  {
    name: "buscar_noticias",
    description:
      "Busca nas notícias de educação que o feed já coletou, além das seis mais recentes que estão na edição. Use quando a pessoa perguntar por um assunto, um programa ou uma medida específica. Devolve título, resumo, data e veículos. Só cite notícia que voltar daqui ou que esteja na edição.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: { termo: { ...text, description: "Duas ou três palavras do assunto, por exemplo: piso dos professores." } },
      required: ["termo"],
    },
  },
  {
    name: "guardar_memoria",
    description: `Atualiza o dossiê de quem dirige a escola. Envie o dossiê inteiro já atualizado, não só o que mudou.
- fatos: só número ou condição que a pessoa afirmou sobre a própria escola. Máximo 8. Uma frase curta.
- prioridades: só o tema que a frase dela já contém. Máximo 4. Não invente análise, custo ou demanda.
- decisoes_abertas: só a decisão que ela deixou aberta. Máximo 3. Não escreva pergunta que você faria.
- Não grave censo, IDEB, FUNDEB, notícia nem dado que veio do sistema da escola.
- Se ela corrigir um fato, substitua.
Exemplo de mensagem: "Tenho 420 alunos, cobro R$ 980, ocupação 78%, pensando em abrir o integral."
Exemplo de dossiê: fatos ["420 alunos no fundamental", "Mensalidade de R$ 980", "Ocupação de 78%"], prioridades ["Abrir tempo integral"], decisoes_abertas ["Se abre o integral"].`,
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        fatos: { type: "array", items: text, maxItems: 8 },
        prioridades: { type: "array", items: text, maxItems: 4 },
        decisoes_abertas: { type: "array", items: text, maxItems: 3 },
      },
      required: ["fatos", "prioridades", "decisoes_abertas"],
    },
  },
  {
    name: "consultar_escolas",
    description:
      "Escolas de um município no Censo Escolar, uma a uma, com a rede e a matrícula por etapa. Use para saber quem são os concorrentes, quantos alunos uma escola tem ou para achar uma escola pelo nome. Com perto_de (código INEP de uma escola que o INEP localiza) devolve as escolas dentro do raio, com a distância em linha reta, mesmo de cidades vizinhas do estado. Devolve até 20: as mais próximas quando há raio, as maiores nos outros casos. Cobre educação básica e profissional; faculdade não está no Censo Escolar.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        cidade: { ...text, description: "Nome do município, com ou sem acento." },
        uf: { ...text, description: "Sigla do estado, por exemplo PE." },
        etapa: { ...text, enum: ["infantil", "fundamental", "medio", "ept"], description: "Só escolas com matrícula nesta etapa; a ordem passa a ser pela matrícula dela." },
        rede: { ...text, enum: ["privada", "publica"] },
        nome: { ...text, description: "Parte do nome da escola no cadastro do INEP." },
        perto_de: { ...text, description: "Código INEP (8 dígitos) da escola que fica no centro do raio." },
        raio_km: { type: "number", description: "Raio em km, de 0,5 a 20. Padrão 2." },
      },
      required: ["cidade", "uf"],
    },
  },
  {
    name: "consultar_reajuste",
    description:
      "IPCA de educação do IBGE: quanto a mensalidade subiu em 12 meses em cada etapa (creche, pré-escola, fundamental, médio, técnico, superior, pós) e no último fevereiro, mês dos reajustes, na área pesquisada do estado e no Brasil, com a inflação geral ao lado. Use quando a pessoa falar de reajuste, preço de mensalidade ou inflação.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: { uf: { ...text, description: "Sigla do estado da escola, por exemplo SP." } },
      required: ["uf"],
    },
  },
];

/** O que a pessoa lê enquanto a consulta roda. */
export const TOOL_LABEL: Record<string, string> = {
  consultar_dados_escola: "Consultando os dados da escola",
  consultar_municipio: "Olhando o município",
  consultar_indicador: "Abrindo a série do indicador",
  buscar_noticias: "Buscando nas notícias",
  guardar_memoria: "Guardando no dossiê",
  consultar_escolas: "Olhando as escolas da região",
  consultar_reajuste: "Abrindo o IPCA de educação",
};

// Com eager_input_streaming a API não confere a entrada contra o esquema: quem
// confere é este código, antes de rodar qualquer consulta.
const short = z.string().trim().max(80);
const inputs = {
  consultar_dados_escola: z.object({
    conjunto: z.enum(["turmas", "matriculas", "interessados", "cobrancas"]),
    agrupar_por: z.array(short).max(3).default([]),
    filtros: z.record(short, z.union([z.string(), z.number()]).transform((value) => String(value).slice(0, 80))).default({}),
  }),
  consultar_municipio: z.object({ cidade: short.min(2), uf: short.optional() }),
  consultar_indicador: z.object({ indicador: short.min(2), territorio: short.default("BR") }),
  buscar_noticias: z.object({ termo: z.string().trim().min(2).max(120) }),
  guardar_memoria: z.object({
    fatos: z.array(z.string()).default([]),
    prioridades: z.array(z.string()).default([]),
    decisoes_abertas: z.array(z.string()).default([]),
  }),
  consultar_escolas: z.object({
    cidade: short.min(2),
    uf: short.min(2),
    etapa: z.enum(["infantil", "fundamental", "medio", "ept"]).optional(),
    rede: z.enum(["privada", "publica"]).optional(),
    nome: short.optional(),
    perto_de: z.union([z.string(), z.number()]).transform(String).pipe(z.string().regex(/^\d{8}$/)).optional(),
    raio_km: z.coerce.number().min(0.5).max(20).default(2),
  }),
  consultar_reajuste: z.object({ uf: short.min(2) }),
};

export type ToolName = keyof typeof inputs;

export function isTool(name: string): name is ToolName {
  return Object.hasOwn(inputs, name);
}

export type ToolResult = { content: string; isError?: boolean };

/** Limite do que volta para o modelo: resultado grande demais vira custo sem virar resposta. */
const MAX_RESULT = 9000;

const ok = (value: unknown): ToolResult => {
  const content = JSON.stringify(value);
  return content.length > MAX_RESULT
    ? { content: `${content.slice(0, MAX_RESULT)}\n[Resultado cortado. Peça um corte mais estreito.]` }
    : { content };
};
const fail = (message: string): ToolResult => ({ content: message, isError: true });

function municipio(row: Municipio) {
  return {
    municipio: row.nome,
    uf: row.uf,
    matriculas_basica_2025: { total: row.mat, infantil: row.inf, fundamental: row.fund, medio: row.med, profissional: row.prof, eja: row.eja },
    rede_publica: row.pub,
    rede_privada: row.priv,
    tempo_integral: row.integral,
    escolas: row.esc,
    populacao_2022: { de_0_a_4: row.p04, de_5_a_9: row.p59, de_10_a_14: row.p1014, de_15_a_17: row.p1517 },
    nascidos_vivos_por_ano: Object.fromEntries(nascimentosDe(row.id).map((ponto) => [ponto.ano, ponto.nascidos])),
  };
}

const ESCOLAS_MAX = 20;

function escola(row: Escola, etapa: EtapaId | undefined, km: number | null) {
  const porEtapa = { creche: row.cre, pre_escola: row.pre, anos_iniciais: row.ai, anos_finais: row.af, medio: row.med, profissional: row.prof, eja: row.eja };
  return {
    codigo_inep: row.id,
    nome: row.nome,
    rede: redeLabel(row),
    ...(etapa ? { alunos_na_etapa: alunos(row, [etapa]) } : {}),
    matriculas: { ...Object.fromEntries(Object.entries(porEtapa).filter(([, valor]) => valor > 0)), total: row.mat },
    ...(km === null ? {} : { km: Math.round(km * 10) / 10 }),
  };
}

const MUNICIPIO_FONTES =
  `Matrícula: INEP, Censo Escolar 2025. População: IBGE, Censo Demográfico 2022. A faixa de idade não é a matrícula da etapa. Nascidos vivos: ${nascimentosFonte}; quem nasce no ano N entra na pré-escola em N+4 e no 1º ano em N+6.`;

type ObservationRow = { year: number; dimension: string; value: number; status: string; note: string | null; indicators: { name: string; unit: string } };
type StoryRow = { title: string; summary: string; published_at: string; articles: { feed_sources: { name: string } }[] };

/** Roda uma consulta pedida pelo modelo. Nunca lança: erro volta como texto, para o modelo se corrigir. */
export async function runTool(name: string, input: unknown, context: ToolContext): Promise<ToolResult> {
  if (!isTool(name)) return fail(`Não existe a consulta ${name}.`);
  const parsed = inputs[name].safeParse(input);
  if (!parsed.success) return fail(JSON.stringify({ INVALID_JSON: JSON.stringify(input ?? null).slice(0, 400) }));

  try {
    switch (name) {
      case "consultar_dados_escola": {
        const args = parsed.data as z.infer<typeof inputs.consultar_dados_escola>;
        const { data, error } = await context.supabase.rpc("school_data_query", {
          p_dataset: args.conjunto,
          p_group_by: args.agrupar_por,
          p_filters: args.filtros,
        });
        if (error) return fail("A consulta aos dados da escola falhou. Responda com o resumo que já está no contexto.");
        const result = data as { erro?: string };
        return result?.erro ? { ...ok(result), isError: true } : ok(result);
      }

      case "consultar_municipio": {
        const args = parsed.data as z.infer<typeof inputs.consultar_municipio>;
        const uf = args.uf?.toUpperCase().slice(0, 2);
        if (uf) {
          const row = findMunicipio(args.cidade, uf);
          if (row) return ok({ ...municipio(row), fontes: MUNICIPIO_FONTES });
        }
        const matches = searchMunicipios(args.cidade, uf);
        if (matches.length === 0) return ok({ encontrados: 0, aviso: "Nenhum município com esse nome no recorte. Não estime." });
        const exact = matches.filter((row) => row.nome.localeCompare(args.cidade, "pt-BR", { sensitivity: "base" }) === 0);
        if (exact.length === 1) return ok({ ...municipio(exact[0]), fontes: MUNICIPIO_FONTES });
        if (matches.length === 1) return ok({ ...municipio(matches[0]), fontes: MUNICIPIO_FONTES });
        return ok({
          aviso: "Mais de um município com esse nome. Consulte de novo com a UF.",
          opcoes: matches.map((row) => `${row.nome} (${row.uf})`),
        });
      }

      case "consultar_indicador": {
        const args = parsed.data as z.infer<typeof inputs.consultar_indicador>;
        const territorio = args.territorio.toUpperCase().slice(0, 2);
        const { data, error } = await context.supabase
          .from("observations")
          .select("year, dimension, value, status, note, indicators!inner(name, unit)")
          .eq("indicators.slug", args.indicador)
          .eq("territory_code", territorio)
          .order("year")
          .limit(200)
          .overrideTypes<ObservationRow[], { merge: false }>();
        if (error) return fail("A base de mercado não respondeu. Use o resumo da base que está no contexto.");
        if (data.length === 0) {
          return ok({
            linhas: 0,
            aviso: `A base não tem ${args.indicador} para ${territorio}. Confira o nome do indicador; nem todos têm corte por estado. Não estime.`,
          });
        }
        return ok({
          indicador: data[0].indicators.name,
          unidade: data[0].indicators.unit,
          territorio,
          serie: data.map((row) => ({
            ano: row.year,
            recorte: row.dimension,
            valor: Number(row.value),
            ...(row.status === "oficial" ? {} : { situacao: row.status }),
            ...(row.note ? { nota: row.note } : {}),
          })),
        });
      }

      case "buscar_noticias": {
        const args = parsed.data as z.infer<typeof inputs.buscar_noticias>;
        const { data, error } = await context.supabase
          .from("stories")
          .select("title, summary, published_at, articles(feed_sources(name))")
          .textSearch("search", args.termo, { type: "websearch", config: "portuguese" })
          .order("published_at", { ascending: false })
          .limit(8)
          .overrideTypes<StoryRow[], { merge: false }>();
        if (error) return fail("A busca no feed falhou. Responda só com a edição que está no contexto.");
        if (data.length === 0) return ok({ encontradas: 0, aviso: "O feed não tem notícia com esse termo. Não cite notícia de memória." });
        return ok(
          data.map((story) => ({
            titulo: story.title,
            resumo: story.summary.slice(0, 280),
            publicada_em: story.published_at.slice(0, 10),
            veiculos: [...new Set(story.articles.map((article) => article.feed_sources.name))],
          })),
        );
      }

      case "consultar_escolas": {
        const args = parsed.data as z.infer<typeof inputs.consultar_escolas>;
        const uf = args.uf.toUpperCase().slice(0, 2);
        const cidade = findMunicipio(args.cidade, uf);
        if (!cidade) return ok({ encontradas: 0, aviso: "Município não encontrado nessa UF. Confira o nome; não estime." });
        const todas = await escolasDaUf(uf);
        const centro = args.perto_de ? todas.find((row) => row.id === Number(args.perto_de)) : undefined;
        if (args.perto_de && (!centro || centro.lat === null || centro.lon === null)) {
          return ok({ encontradas: 0, aviso: centro ? "O INEP não tem a localização dessa escola: consulte sem perto_de, pelo município." : "Código INEP não encontrado nesse estado." });
        }
        const ponto = centro && centro.lat !== null && centro.lon !== null ? { lat: centro.lat, lon: centro.lon } : null;
        let linhas = (args.nome ? buscarEscolas(todas, Number(cidade.id), args.nome, 50) : todas)
          .filter((row) => (ponto ? row.lat !== null && row.lon !== null && row.id !== centro?.id : row.mun === Number(cidade.id)))
          .filter((row) => (args.etapa ? alunos(row, [args.etapa]) > 0 : true))
          .filter((row) => (args.rede ? ehPrivada(row) === (args.rede === "privada") : true))
          .map((row) => ({ row, km: ponto && row.lat !== null && row.lon !== null ? distanciaKm(ponto, { lat: row.lat, lon: row.lon }) : null }));
        if (ponto) linhas = linhas.filter((item) => (item.km ?? Infinity) <= args.raio_km);
        const peso = (row: Escola) => (args.etapa ? alunos(row, [args.etapa]) : row.mat);
        linhas.sort((a, b) => (ponto ? (a.km ?? 0) - (b.km ?? 0) : peso(b.row) - peso(a.row)));
        if (linhas.length === 0) return ok({ encontradas: 0, aviso: "Nenhuma escola nesse corte. Não estime." });
        return ok({
          municipio: cidade.nome,
          uf,
          ano: escolasMeta.ano,
          ...(args.etapa ? { etapa: etapasLabel([args.etapa]) } : {}),
          ...(ponto && centro ? { centro: centro.nome, raio_km: args.raio_km } : {}),
          encontradas: linhas.length,
          alunos_no_corte: linhas.reduce((soma, item) => soma + peso(item.row), 0),
          ...(linhas.length > ESCOLAS_MAX ? { aviso: `Mostrando ${ESCOLAS_MAX} de ${linhas.length}. Os totais acima contam todas.` } : {}),
          escolas: linhas.slice(0, ESCOLAS_MAX).map((item) => escola(item.row, args.etapa, item.km)),
          fontes: `INEP, microdados do Censo Escolar ${escolasMeta.ano}${ponto ? " e Catálogo de Escolas (coordenadas); distância em linha reta; escola sem coordenada fica fora do raio" : ""}.`,
        });
      }

      case "consultar_reajuste": {
        const args = parsed.data as z.infer<typeof inputs.consultar_reajuste>;
        const dados = reajuste(args.uf.toUpperCase().slice(0, 2), "");
        return ok({
          area: dados.area,
          ...(dados.nacional ? { aviso: "O IBGE não pesquisa preços nesse estado: os números são do Brasil." } : {}),
          ate: dados.mes,
          inflacao_geral_12_meses_pct: dados.inflacao,
          inflacao_geral_brasil_12_meses_pct: dados.inflacaoBrasil,
          mensalidade: dados.itens.map((item) => ({
            etapa: item.label,
            alta_12_meses_pct: item.acum12,
            brasil_12_meses_pct: item.brasil,
            ...(dados.fevereiro ? { [`variacao_${dados.fevereiro}_pct`]: item.fevereiro } : {}),
          })),
          fontes: `${ipcaFonte}. É a variação do preço das mensalidades que o IBGE pesquisa; não é índice oficial de reajuste.`,
        });
      }

      case "guardar_memoria": {
        const args = parsed.data as z.infer<typeof inputs.guardar_memoria>;
        const next = normalizeMemory(
          { facts: args.fatos, priorities: args.prioridades, openQuestions: args.decisoes_abertas },
          context.memory.turns,
        );
        context.memory = next;
        context.dirty = true;
        return ok({ guardado: true });
      }
    }
  } catch {
    return fail("A consulta falhou. Responda com o que já está no contexto.");
  }
}
