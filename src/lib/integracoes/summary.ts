// O resumo dos dados integrados, como a função school_data_summary() devolve,
// e a versão em texto que entra no contexto do analista.

export type SchoolData = {
  registros: { turmas: number; matriculas: number; interessados: number; cobrancas: number };
  atualizado_em: string | null;
  ano_letivo: number | null;
  matriculas_por_ano: { ano: number; ativas: number; saidas: number; total: number }[];
  matriculas_por_etapa: { etapa: string; turno: string; ativas: number }[];
  turmas: { nome: string; etapa: string; serie: string; turno: string; vagas: number | null; ativas: number; ocupacao: number | null }[];
  funil_por_situacao: { situacao: string; total: number }[];
  funil_por_origem: { origem: string; total: number; visitaram: number; matriculados: number }[];
  funil_por_mes: { mes: string; novos: number; matriculados: number }[];
  financeiro_por_mes: {
    competencia: string;
    faturado: number | null;
    recebido: number | null;
    em_atraso: number | null;
    descontos: number | null;
    cobrancas_em_atraso: number;
  }[];
};

export const ETAPA_LABEL: Record<string, string> = {
  infantil: "Educação infantil",
  fundamental_1: "Fundamental 1",
  fundamental_2: "Fundamental 2",
  medio: "Ensino médio",
  tecnico: "Técnico",
  superior: "Superior",
  eja: "EJA",
  outro: "Outra etapa",
};

export const TURNO_LABEL: Record<string, string> = { manha: "manhã", tarde: "tarde", noite: "noite", integral: "integral" };

export const SITUACAO_LABEL: Record<string, string> = {
  novo: "Novo",
  visita_agendada: "Visita agendada",
  visitou: "Visitou",
  matriculado: "Matriculado",
  perdido: "Perdido",
};

export function hasData(data: SchoolData): boolean {
  const { turmas, matriculas, interessados, cobrancas } = data.registros;
  return turmas + matriculas + interessados + cobrancas > 0;
}

/** Números de cabeçalho calculados a partir do resumo. */
export function headline(data: SchoolData) {
  const year = data.matriculas_por_ano.find((row) => row.ano === data.ano_letivo);
  const seats = data.turmas.reduce((sum, row) => sum + (row.vagas ?? 0), 0);
  const seated = data.turmas.reduce((sum, row) => sum + (row.vagas ? row.ativas : 0), 0);
  const leads = data.funil_por_situacao.reduce((sum, row) => sum + row.total, 0);
  const enrolled = data.funil_por_situacao.find((row) => row.situacao === "matriculado")?.total ?? 0;
  const lastMonth = data.financeiro_por_mes[data.financeiro_por_mes.length - 1];
  return {
    active: year?.ativas,
    left: year?.saidas,
    occupancy: seats > 0 ? (seated / seats) * 100 : undefined,
    seats,
    leads,
    conversion: leads > 0 ? (enrolled / leads) * 100 : undefined,
    lastMonth,
    overdueShare:
      lastMonth?.faturado && lastMonth.em_atraso != null ? (Number(lastMonth.em_atraso) / Number(lastMonth.faturado)) * 100 : undefined,
  };
}

const n = (value: number | null | undefined) => Number(value ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

/**
 * Os dados integrados em texto, para o analista. Só agregados por turma,
 * origem e mês: nenhum registro individual e nenhum dado que identifique alguém.
 */
export function dataBrief(data: SchoolData): string {
  if (!hasData(data)) return "A instituição ainda não ligou nenhum sistema. Os números dela vêm só da ficha.";

  const lines: string[] = [];
  const updated = data.atualizado_em ? new Date(data.atualizado_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "data desconhecida";
  lines.push(`Recebidos do sistema da instituição, última atualização em ${updated}. Sem nome nem documento de aluno.`);

  for (const row of data.matriculas_por_ano) {
    lines.push(`Ano letivo ${row.ano}: ${n(row.ativas)} matrículas ativas, ${n(row.saidas)} saídas (canceladas, transferidas ou trancadas), ${n(row.total)} no total.`);
  }
  if (data.matriculas_por_etapa.length) {
    lines.push(
      `Ativas por etapa e turno em ${data.ano_letivo}: ` +
        data.matriculas_por_etapa.map((row) => `${ETAPA_LABEL[row.etapa] ?? row.etapa}${row.turno ? ` ${TURNO_LABEL[row.turno] ?? row.turno}` : ""} ${n(row.ativas)}`).join("; ") +
        ".",
    );
  }
  if (data.turmas.length) {
    lines.push("Turmas, da mais vazia para a mais cheia (vagas, matrículas ativas, ocupação):");
    for (const row of data.turmas.slice(0, 40)) {
      const where = [ETAPA_LABEL[row.etapa] ?? row.etapa, row.serie, TURNO_LABEL[row.turno] ?? row.turno].filter(Boolean).join(", ");
      lines.push(`- ${row.nome || row.serie || "Turma"} (${where}): ${row.vagas ?? "sem"} vagas, ${n(row.ativas)} ativas${row.ocupacao != null ? `, ${String(row.ocupacao).replace(".", ",")}%` : ""}`);
    }
  }
  if (data.funil_por_situacao.length) {
    lines.push(`Interessados nos últimos 12 meses por situação: ${data.funil_por_situacao.map((row) => `${SITUACAO_LABEL[row.situacao] ?? row.situacao} ${n(row.total)}`).join("; ")}.`);
  }
  if (data.funil_por_origem.length) {
    lines.push(`Por origem: ${data.funil_por_origem.map((row) => `${row.origem} ${n(row.total)} interessados, ${n(row.visitaram)} visitaram, ${n(row.matriculados)} matricularam`).join("; ")}.`);
  }
  if (data.funil_por_mes.length) {
    lines.push(`Por mês: ${data.funil_por_mes.map((row) => `${row.mes} ${n(row.novos)} novos, ${n(row.matriculados)} matriculados`).join("; ")}.`);
  }
  if (data.financeiro_por_mes.length) {
    lines.push("Mensalidades por competência, em reais (faturado já com desconto):");
    for (const row of data.financeiro_por_mes) {
      lines.push(`- ${row.competencia}: faturado ${n(row.faturado)}, recebido ${n(row.recebido)}, em atraso ${n(row.em_atraso)} (${n(row.cobrancas_em_atraso)} cobranças), descontos ${n(row.descontos)}`);
    }
  }
  return lines.join("\n");
}

/** Regras do analista para os dados integrados. Entram no prompt só quando há dados. */
export const DATA_RULES = `Dados do sistema da instituição
- Quando existirem, são a fonte para matrícula, ocupação, captação e mensalidade desta instituição. Valem mais que a ficha e mais que o censo para o caso dela.
- Ao usar um número dali, escreva "Sistema da escola" em Fontes.
- Não invente turma, origem, mês nem valor que não esteja na lista. Se o corte pedido não existe, diga que a integração ainda não enviou esse dado.
- Os dados chegam sem nome e sem documento. Se pedirem um aluno ou uma família específica, diga que a base não identifica pessoas.`;
