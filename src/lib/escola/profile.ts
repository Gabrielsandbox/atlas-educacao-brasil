// Validação e leitura da ficha da instituição. As regras vieram do protótipo:
// segmento, nome e papel são obrigatórios; o resto é contexto opcional.

import { dependences, isSchoolSegment, roles, segments, shifts, states, teachingLevels, type Profile } from "./account";

export type ProfileRow = {
  segment: string;
  institution_name: string;
  teaching_level: string;
  role_title: string;
  city: string;
  state: string;
  address: string;
  neighborhood: string;
  courses: string;
  hours: string;
  shifts: string;
  dependence: string;
  enrollment: string;
  tuition: string;
  occupancy: string;
};

export const PROFILE_COLUMNS =
  "segment, institution_name, teaching_level, role_title, city, state, address, neighborhood, courses, hours, shifts, dependence, enrollment, tuition, occupancy";

export function toProfile(row: ProfileRow): Profile {
  return {
    segment: row.segment,
    institutionName: row.institution_name,
    teachingLevel: row.teaching_level,
    roleTitle: row.role_title,
    city: row.city,
    state: row.state,
    address: row.address,
    neighborhood: row.neighborhood,
    courses: row.courses,
    hours: row.hours,
    shifts: row.shifts,
    dependence: row.dependence,
    enrollment: row.enrollment,
    tuition: row.tuition,
    occupancy: row.occupancy,
  };
}

export function toRow(profile: Profile): ProfileRow {
  return {
    segment: profile.segment,
    institution_name: profile.institutionName,
    teaching_level: profile.teachingLevel,
    role_title: profile.roleTitle,
    city: profile.city,
    state: profile.state,
    address: profile.address,
    neighborhood: profile.neighborhood,
    courses: profile.courses,
    hours: profile.hours,
    shifts: profile.shifts,
    dependence: profile.dependence,
    enrollment: profile.enrollment,
    tuition: profile.tuition,
    occupancy: profile.occupancy,
  };
}

function clip(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

const has = (list: readonly { id: string }[], id: string) => list.some((item) => item.id === id);

export type ProfileResult = { profile: Profile; errors?: undefined } | { profile?: undefined; errors: Record<string, string> };

/** Limpa e valida o que veio do formulário. Devolve a ficha pronta ou os erros por campo. */
export function parseProfile(input: Record<string, unknown>): ProfileResult {
  const segment = clip(input.segment, 40);
  const school = isSchoolSegment(segment);
  const teachingLevel = school ? clip(input.teachingLevel, 40) : "";
  const state = clip(input.state, 2).toUpperCase();
  const dependence = clip(input.dependence, 20);
  const profile: Profile = {
    segment,
    institutionName: clip(input.institutionName, 160),
    teachingLevel,
    roleTitle: clip(input.roleTitle, 40),
    city: clip(input.city, 80),
    state,
    address: clip(input.address, 180),
    neighborhood: clip(input.neighborhood, 80),
    courses: clip(input.courses, 400),
    hours: clip(input.hours, 80),
    shifts: clip(input.shifts, 80)
      .split(",")
      .map((item) => item.trim())
      .filter((item) => has(shifts, item))
      .join(","),
    dependence,
    enrollment: clip(input.enrollment, 12).replace(/[^\d]/g, ""),
    tuition: clip(input.tuition, 20),
    occupancy: clip(input.occupancy, 12),
  };

  const errors: Record<string, string> = {};
  if (!has(segments, segment)) errors.segment = "Escolha o segmento.";
  if (profile.institutionName.length < 2) errors.institutionName = "Informe o nome da instituição.";
  if (school && !has(teachingLevels, teachingLevel)) errors.teachingLevel = "Informe a etapa de ensino.";
  if (!has(roles, profile.roleTitle)) errors.roleTitle = "Informe o seu papel.";
  if (state && !(states as readonly string[]).includes(state)) errors.state = "Escolha a UF.";
  if (dependence && !has(dependences, dependence)) errors.dependence = "Dependência inválida.";

  return Object.keys(errors).length ? { errors } : { profile };
}

/** A ficha em texto corrido, para o analista. Campos vazios ficam de fora. */
export function institutionBrief(profile: Profile): string {
  const dependence = dependences.find((item) => item.id === profile.dependence)?.label ?? "";
  const shiftLabel = profile.shifts
    .split(",")
    .map((id) => shifts.find((item) => item.id === id)?.label ?? "")
    .filter(Boolean)
    .join(", ");
  const lines = [
    ["Segmento", profile.segment],
    ["Nome", profile.institutionName],
    ["Etapa", profile.teachingLevel],
    ["Papel", profile.roleTitle],
    ["Cidade", profile.city],
    ["UF", profile.state],
    ["Endereço", profile.address],
    ["Bairro", profile.neighborhood],
    ["Dependência", dependence],
    ["Cursos ou séries", profile.courses],
    ["Horário", profile.hours],
    ["Turnos", shiftLabel],
    ["Matrículas da instituição", profile.enrollment],
    ["Mensalidade", profile.tuition],
    ["Ocupação das turmas", profile.occupancy],
  ].filter(([, value]) => value.trim().length > 0);
  if (lines.length === 0) return "Ficha ainda vazia.";
  return lines.map(([label, value]) => `${label}: ${value}`).join("\n");
}
