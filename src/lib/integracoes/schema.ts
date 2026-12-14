// Contrato da API de ingestão: os quatro conjuntos de dados que um sistema
// escolar pode enviar. Só os campos listados aqui são aceitos. Qualquer outro
// (nome, CPF, telefone, e-mail) é descartado antes de chegar ao banco.

import { z } from "zod";

const id = z.coerce.string().trim().min(1, "id é obrigatório").max(120);
const optionalId = z.coerce.string().trim().max(120).optional();
const text = (max: number) => z.string().trim().max(max).optional();
const date = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "use o formato AAAA-MM-DD")
  .refine((value) => !Number.isNaN(Date.parse(value)), "data inexistente");
const year = z.coerce.number().int().min(2000).max(2100);

export const ETAPAS = ["infantil", "fundamental_1", "fundamental_2", "medio", "tecnico", "superior", "eja", "outro"] as const;
export const TURNOS = ["manha", "tarde", "noite", "integral"] as const;
const etapa = z.enum(ETAPAS, { error: `etapa deve ser uma de: ${ETAPAS.join(", ")}` });
const turno = z.enum(TURNOS, { error: `turno deve ser um de: ${TURNOS.join(", ")}` }).optional();

const turmas = z.object({
  id,
  ano_letivo: year,
  etapa,
  serie: text(60),
  nome: text(80),
  turno,
  vagas: z.coerce.number().int().min(0).max(100_000).optional(),
});

const matriculas = z.object({
  id,
  turma_id: optionalId,
  ano_letivo: year,
  etapa,
  serie: text(60),
  turno,
  situacao: z.enum(["ativa", "cancelada", "transferida", "concluida", "trancada"]),
  data_matricula: date.optional(),
  data_saida: date.optional(),
});

const interessados = z.object({
  id,
  etapa: etapa.optional(),
  serie: text(60),
  origem: text(80),
  situacao: z.enum(["novo", "visita_agendada", "visitou", "matriculado", "perdido"]),
  criado_em: date,
  visitou_em: date.optional(),
  matriculou_em: date.optional(),
  motivo_perda: text(160),
});

const cobrancas = z.object({
  id,
  matricula_id: optionalId,
  // Mês de competência, "AAAA-MM". Vai para o banco como o primeiro dia do mês.
  competencia: z
    .string()
    .trim()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "use o formato AAAA-MM")
    .transform((value) => `${value}-01`),
  valor: z.coerce.number().min(0).max(10_000_000),
  desconto: z.coerce.number().min(0).max(10_000_000).optional(),
  situacao: z.enum(["paga", "aberta", "atrasada", "cancelada"]),
  vencimento: date.optional(),
  pago_em: date.optional(),
});

export const DATASETS = { turmas, matriculas, interessados, cobrancas } as const;
export type Dataset = keyof typeof DATASETS;
export const MAX_BATCH = 1000;

export function isDataset(value: string): value is Dataset {
  // Object.hasOwn, e não `in`: nomes herdados, como "constructor", não são conjuntos.
  return Object.hasOwn(DATASETS, value);
}

export type Rejected = { indice: number; id: string | null; motivo: string };
export type Normalized = { records: Record<string, unknown>[]; rejected: Rejected[] };

/**
 * Valida um lote. Cada registro inválido é rejeitado com o motivo, sem derrubar
 * os demais. Quando um id se repete no lote, vale a última ocorrência.
 */
export function normalize(dataset: Dataset, input: unknown[]): Normalized {
  const schema = DATASETS[dataset];
  const byId = new Map<string, Record<string, unknown>>();
  const rejected: Rejected[] = [];

  input.forEach((item, indice) => {
    const parsed = schema.safeParse(item);
    if (parsed.success) {
      byId.set(parsed.data.id, parsed.data);
      return;
    }
    const issue = parsed.error.issues[0];
    const field = issue.path.join(".");
    const rawId = item && typeof item === "object" && "id" in item ? String((item as { id: unknown }).id) : null;
    rejected.push({ indice, id: rawId, motivo: field ? `${field}: ${issue.message}` : issue.message });
  });

  return { records: [...byId.values()], rejected };
}

/** Campos de cada conjunto, para a documentação na tela de integrações. */
export const FIELDS: Record<Dataset, { name: string; required: boolean; note: string }[]> = {
  turmas: [
    { name: "id", required: true, note: "Identificador da turma no seu sistema." },
    { name: "ano_letivo", required: true, note: "Ex.: 2026." },
    { name: "etapa", required: true, note: ETAPAS.join(", ") + "." },
    { name: "serie", required: false, note: "Ex.: 3º ano." },
    { name: "nome", required: false, note: "Ex.: 3º A." },
    { name: "turno", required: false, note: TURNOS.join(", ") + "." },
    { name: "vagas", required: false, note: "Capacidade da turma. Sem ela não há ocupação." },
  ],
  matriculas: [
    { name: "id", required: true, note: "Identificador da matrícula. Não envie nome nem documento." },
    { name: "turma_id", required: false, note: "O id da turma, para calcular a ocupação." },
    { name: "ano_letivo", required: true, note: "Ex.: 2026." },
    { name: "etapa", required: true, note: ETAPAS.join(", ") + "." },
    { name: "serie", required: false, note: "Ex.: 3º ano." },
    { name: "turno", required: false, note: TURNOS.join(", ") + "." },
    { name: "situacao", required: true, note: "ativa, cancelada, transferida, concluida, trancada." },
    { name: "data_matricula", required: false, note: "AAAA-MM-DD." },
    { name: "data_saida", required: false, note: "AAAA-MM-DD." },
  ],
  interessados: [
    { name: "id", required: true, note: "Identificador do interessado no seu CRM." },
    { name: "situacao", required: true, note: "novo, visita_agendada, visitou, matriculado, perdido." },
    { name: "criado_em", required: true, note: "AAAA-MM-DD." },
    { name: "etapa", required: false, note: ETAPAS.join(", ") + "." },
    { name: "serie", required: false, note: "Série de interesse." },
    { name: "origem", required: false, note: "Ex.: Indicação, Google, Instagram." },
    { name: "visitou_em", required: false, note: "AAAA-MM-DD." },
    { name: "matriculou_em", required: false, note: "AAAA-MM-DD." },
    { name: "motivo_perda", required: false, note: "Ex.: preço, distância." },
  ],
  cobrancas: [
    { name: "id", required: true, note: "Identificador da cobrança." },
    { name: "competencia", required: true, note: "Mês de referência, AAAA-MM." },
    { name: "valor", required: true, note: "Valor cheio, em reais. Ex.: 980.00." },
    { name: "situacao", required: true, note: "paga, aberta, atrasada, cancelada." },
    { name: "desconto", required: false, note: "Em reais." },
    { name: "matricula_id", required: false, note: "O id da matrícula." },
    { name: "vencimento", required: false, note: "AAAA-MM-DD." },
    { name: "pago_em", required: false, note: "AAAA-MM-DD." },
  ],
};
