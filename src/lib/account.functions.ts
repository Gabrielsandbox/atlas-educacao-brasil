import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql, type Sql } from "@/lib/db";
import { dependences, isSchoolSegment, plans, shifts, type PlanIntent, type Profile } from "@/lib/account";

const segmentIds = new Set(["escola", "rede", "faculdade", "profissional", "gestao", "pesquisa"]);
const levelIds = new Set(["infantil", "fundamental", "medio", "superior", "ept", "varias", ""]);
const dependenceIds = new Set(["", ...dependences.map((item) => item.id)]);
const shiftIds = new Set(shifts.map((item) => item.id));
const planIds = new Set(plans.map((plan) => plan.id));

type ProfileRow = {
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

function clip(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function toProfile(row: ProfileRow): Profile {
  return {
    segment: row.segment,
    institutionName: row.institution_name,
    teachingLevel: row.teaching_level,
    roleTitle: row.role_title,
    city: row.city,
    state: row.state,
    address: row.address ?? "",
    neighborhood: row.neighborhood ?? "",
    courses: row.courses ?? "",
    hours: row.hours ?? "",
    shifts: row.shifts ?? "",
    dependence: row.dependence ?? "",
    enrollment: row.enrollment ?? "",
    tuition: row.tuition ?? "",
    occupancy: row.occupancy ?? "",
  };
}

export async function readInstitution(sql: Sql, userId: string): Promise<Profile | null> {
  const rows = await sql<ProfileRow>`select segment, institution_name, teaching_level, role_title, city, state,
      address, neighborhood, courses, hours, shifts, dependence, enrollment, tuition, occupancy
    from institution_profiles where user_id = ${userId}`;
  return rows[0] ? toProfile(rows[0]) : null;
}

export function institutionBrief(profile: Profile) {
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

export const getProfile = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<Profile | null> => {
    const sql = await getSql();
    return readInstitution(sql, context.userId);
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: Profile) => {
    const segment = clip(input.segment, 40);
    const institutionName = clip(input.institutionName, 160);
    const teachingLevel = clip(input.teachingLevel, 40);
    const roleTitle = clip(input.roleTitle, 40);
    const city = clip(input.city, 80);
    const state = clip(input.state, 2).toUpperCase();
    const address = clip(input.address, 180);
    const neighborhood = clip(input.neighborhood, 80);
    const courses = clip(input.courses, 400);
    const hours = clip(input.hours, 80);
    const dependence = clip(input.dependence, 20);
    const enrollment = clip(input.enrollment, 12).replace(/[^\d]/g, "");
    const tuition = clip(input.tuition, 20);
    const occupancy = clip(input.occupancy, 12);
    const selectedShifts = clip(input.shifts, 80)
      .split(",")
      .map((item) => item.trim())
      .filter((item) => shiftIds.has(item as (typeof shifts)[number]["id"]));
    if (!segmentIds.has(segment)) throw new Error("Escolha o segmento.");
    if (institutionName.length < 2) throw new Error("Informe o nome da instituição.");
    if (isSchoolSegment(segment) && (!teachingLevel || !levelIds.has(teachingLevel))) {
      throw new Error("Informe a etapa de ensino.");
    }
    if (roleTitle.length < 2) throw new Error("Informe o seu papel.");
    if (!dependenceIds.has(dependence)) throw new Error("Dependência inválida.");
    return {
      segment,
      institutionName,
      teachingLevel: isSchoolSegment(segment) ? teachingLevel : "",
      roleTitle,
      city,
      state,
      address,
      neighborhood,
      courses,
      hours,
      shifts: selectedShifts.join(","),
      dependence,
      enrollment,
      tuition,
      occupancy,
    };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    await sql`insert into institution_profiles (
        user_id, segment, institution_name, teaching_level, role_title, city, state,
        address, neighborhood, courses, hours, shifts, dependence, enrollment, tuition, occupancy
      ) values (
        ${context.userId}, ${data.segment}, ${data.institutionName}, ${data.teachingLevel},
        ${data.roleTitle}, ${data.city}, ${data.state}, ${data.address}, ${data.neighborhood},
        ${data.courses}, ${data.hours}, ${data.shifts}, ${data.dependence}, ${data.enrollment},
        ${data.tuition}, ${data.occupancy}
      )
      on conflict (user_id) do update set
        segment = excluded.segment,
        institution_name = excluded.institution_name,
        teaching_level = excluded.teaching_level,
        role_title = excluded.role_title,
        city = excluded.city,
        state = excluded.state,
        address = excluded.address,
        neighborhood = excluded.neighborhood,
        courses = excluded.courses,
        hours = excluded.hours,
        shifts = excluded.shifts,
        dependence = excluded.dependence,
        enrollment = excluded.enrollment,
        tuition = excluded.tuition,
        occupancy = excluded.occupancy`;
    return { ok: true };
  });

export const getPlanIntent = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<PlanIntent | null> => {
    const sql = await getSql();
    const rows = await sql<{ plan_code: string; billing_interval: string; status: string }>`
      select plan_code, billing_interval, status from plan_intents where user_id = ${context.userId}`;
    const row = rows[0];
    if (!row) return null;
    return { planCode: row.plan_code, billingInterval: row.billing_interval, status: row.status };
  });

export const savePlanIntent = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { planCode: string; billingInterval: string }) => {
    if (!planIds.has(input.planCode as (typeof plans)[number]["id"])) throw new Error("Plano inválido.");
    if (input.billingInterval !== "mensal" && input.billingInterval !== "anual") {
      throw new Error("Intervalo inválido.");
    }
    return input;
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    await sql`insert into plan_intents (user_id, plan_code, billing_interval, status, updated_at)
      values (${context.userId}, ${data.planCode}, ${data.billingInterval}, 'aguardando_provedor', now())
      on conflict (user_id) do update set
        plan_code = excluded.plan_code,
        billing_interval = excluded.billing_interval,
        status = 'aguardando_provedor',
        updated_at = now()`;
    return { ok: true, status: "aguardando_provedor" as const };
  });
