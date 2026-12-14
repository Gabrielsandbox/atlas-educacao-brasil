"use client";

import { useActionState, useState } from "react";

import { Field, SelectField, TextareaField } from "@/components/ui/field";

import { CityField } from "./city-field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import type { FormState } from "@/lib/actions/auth";
import { saveProfile } from "@/lib/actions/school";
import {
  dependences,
  isSchoolSegment,
  roles,
  segments,
  shifts,
  states,
  teachingLevels,
  type Profile,
} from "@/lib/escola/account";

const EMPTY: FormState = {};
const options = (list: readonly { id: string; label: string }[]) => list.map((item) => ({ value: item.id, label: item.label }));

/** Ficha da instituição. `editing` é falso na primeira vez, quando salvar leva ao assistente. */
export function InstitutionForm({ profile, editing }: { profile: Profile; editing: boolean }) {
  const [state, action] = useActionState(saveProfile, EMPTY);
  // Depois de um erro, o formulário volta com o que a pessoa tinha digitado.
  const value = (key: keyof Profile) => state.values?.[key] ?? profile[key];
  const [segment, setSegment] = useState(profile.segment);
  const [uf, setUf] = useState(profile.state);
  const school = isSchoolSegment(segment);
  const selectedShifts = value("shifts").split(",").filter(Boolean);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.message ? <Notice tone="success">{state.message}</Notice> : null}

      <SelectField
        label="Segmento"
        name="segment"
        value={segment}
        onChange={(event) => setSegment(event.target.value)}
        options={options(segments)}
        error={errors.segment}
      />
      <Field
        label={school ? "Nome da instituição de ensino" : "Organização"}
        name="institutionName"
        defaultValue={value("institutionName")}
        error={errors.institutionName}
        required
      />
      {school ? (
        <SelectField
          label="Etapa de ensino"
          name="teachingLevel"
          defaultValue={value("teachingLevel")}
          placeholder="Selecione"
          options={options(teachingLevels)}
          error={errors.teachingLevel}
          required
        />
      ) : null}
      <SelectField
        label="Seu papel"
        name="roleTitle"
        defaultValue={value("roleTitle")}
        placeholder="Selecione"
        options={options(roles)}
        error={errors.roleTitle}
        required
      />
      <div className="grid grid-cols-[minmax(0,1fr)_6rem] items-start gap-3">
        <CityField defaultValue={value("city")} uf={uf} onPick={(city) => setUf(city.uf)} />
        <SelectField
          label="UF"
          name="state"
          value={uf}
          onChange={(event) => setUf(event.target.value)}
          options={states.map((item) => ({ value: item, label: item }))}
          error={errors.state}
        />
      </div>

      <fieldset className="mt-3 flex flex-col gap-5 border-t border-line pt-6">
        <legend className="float-left w-full">
          <span className="block font-semibold text-ink">Contexto da instituição</span>
          <span className="mt-1 block text-sm text-ink-2">
            Opcional. Sem isso, o assistente fala do mercado nacional. Com isso, ele responde para esta escola.
          </span>
        </legend>
        <Field label="Endereço" name="address" defaultValue={value("address")} autoComplete="street-address" />
        <Field label="Bairro" name="neighborhood" defaultValue={value("neighborhood")} />
        <SelectField
          label="Dependência"
          name="dependence"
          defaultValue={value("dependence")}
          placeholder="Não informar"
          options={options(dependences)}
          error={errors.dependence}
        />
        <TextareaField
          label="Cursos ou séries"
          name="courses"
          defaultValue={value("courses")}
          hint="Por exemplo: fundamental 1, médio regular, técnico em administração."
        />
        <Field label="Horário de funcionamento" name="hours" defaultValue={value("hours")} />
        <fieldset>
          <legend className="text-sm font-medium text-ink">Turnos</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {shifts.map((item) => (
              <label
                key={item.id}
                className="flex h-10 cursor-pointer items-center rounded-full border border-line-strong px-4 text-sm font-medium text-ink-2 transition-colors has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-strong has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
              >
                <input type="checkbox" name="shifts" value={item.id} defaultChecked={selectedShifts.includes(item.id)} className="sr-only" />
                {item.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Matrículas" name="enrollment" inputMode="numeric" defaultValue={value("enrollment")} hint="Ex.: 420" />
          <Field label="Mensalidade" name="tuition" defaultValue={value("tuition")} hint="Ex.: R$ 980" />
          <Field label="Ocupação" name="occupancy" defaultValue={value("occupancy")} hint="Ex.: 78%" />
        </div>
      </fieldset>

      <SubmitButton className="mt-2 h-11 w-full">{editing ? "Salvar ficha" : "Entrar no Atlas"}</SubmitButton>
    </form>
  );
}
