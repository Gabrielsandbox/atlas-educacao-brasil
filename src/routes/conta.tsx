import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { isSchoolSegment, dependences, emptyProfile, roles, segments, shifts, states, teachingLevels, type Profile } from "@/lib/account";
import { getProfile, savePlanIntent, saveProfile } from "@/lib/account.functions";
import { Mark } from "@/components/site/site-header";

export const Route = createFileRoute("/conta")({
  component: ContaPage,
});

const empty: Profile = emptyProfile;

function ContaPage() {
  const { user, isPending } = useCurrentUserState();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile>(empty);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const school = isSchoolSegment(profile.segment);

  useEffect(() => {
    if (!user) return;
    let live = true;
    getProfile()
      .then((row) => {
        if (!live) return;
        if (row) {
          setProfile({ ...empty, ...row });
          setEditing(true);
        }
        setReady(true);
      })
      .catch(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [user?.id]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await saveProfile({
        data: { ...profile, teachingLevel: school ? profile.teachingLevel : "" },
      });
      const raw = sessionStorage.getItem("atlas.plan");
      if (raw) {
        const pendingPlan = JSON.parse(raw) as { planCode?: string; billingInterval?: string };
        if (pendingPlan.planCode && pendingPlan.billingInterval) {
          await savePlanIntent({
            data: { planCode: pendingPlan.planCode, billingInterval: pendingPlan.billingInterval },
          });
        }
        sessionStorage.removeItem("atlas.plan");
      }
      await navigate({ to: "/chat", search: { t: undefined, q: undefined } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar.");
    } finally {
      setPending(false);
    }
  }

  if (isPending || (user && !ready)) {
    return <div className="min-h-screen bg-bg" />;
  }
  if (!user) return <RedirectToSignIn />;

  return (
    <div className="min-h-screen bg-bg md:grid md:h-dvh md:grid-cols-2 md:overflow-hidden">
      <aside className="field-dots hidden flex-col justify-between border-r border-line p-10 md:flex">
        <Mark />
        <div>
          <p className="font-mono text-xs text-accent">Passo 2 de 2</p>
          <h2 className="mt-3 max-w-sm text-4xl font-semibold tracking-tight">A ficha deixa o assistente no seu caso.</h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Segmento e papel são o mínimo. Endereço, cursos, horário e matrícula são opcionais. Com eles, a resposta deixa de ser a do Brasil e passa a ser a da sua escola.
          </p>
        </div>
        <p className="text-xs text-faint">Isso não aparece no atlas público.</p>
      </aside>
      <main className="overflow-y-auto px-4 py-8 md:h-dvh md:px-12 md:py-16">
        <Mark className="mb-8 md:hidden" />
        <p className="font-mono text-xs text-accent md:hidden">Passo 2 de 2</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">A instituição</h1>
        <form className="mt-8 max-w-md space-y-4" onSubmit={(event) => void onSubmit(event)}>
          <Select
            label="Segmento"
            value={profile.segment}
            onChange={(segment) => setProfile({ ...profile, segment })}
            options={segments.map((item) => ({ value: item.id, label: item.label }))}
          />
          <Field
            label={school ? "Nome da instituição de ensino" : "Organização"}
            value={profile.institutionName}
            onChange={(institutionName) => setProfile({ ...profile, institutionName })}
          />
          {school ? (
            <Select
              label="Etapa de ensino"
              value={profile.teachingLevel}
              placeholder="Selecione"
              onChange={(teachingLevel) => setProfile({ ...profile, teachingLevel })}
              options={teachingLevels.map((item) => ({ value: item.id, label: item.label }))}
            />
          ) : null}
          <Select
            label="Seu papel"
            value={profile.roleTitle}
            placeholder="Selecione"
            onChange={(roleTitle) => setProfile({ ...profile, roleTitle })}
            options={roles.map((item) => ({ value: item.id, label: item.label }))}
          />
          <div className="grid grid-cols-4 gap-3">
            <div className="col-span-3">
              <Field label="Cidade" value={profile.city} onChange={(city) => setProfile({ ...profile, city })} />
            </div>
            <Select
              label="UF"
              value={profile.state}
              onChange={(state) => setProfile({ ...profile, state })}
              options={states.map((uf) => ({ value: uf, label: uf }))}
            />
          </div>

          <div className="border-t border-line pt-5">
            <p className="text-sm font-medium">Contexto da instituição</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Opcional. Sem isso, o assistente fala do mercado nacional. Com isso, ele responde para esta escola.
            </p>
          </div>
          <Field
            label="Endereço"
            value={profile.address}
            onChange={(address) => setProfile({ ...profile, address })}
          />
          <Field
            label="Bairro"
            value={profile.neighborhood}
            onChange={(neighborhood) => setProfile({ ...profile, neighborhood })}
          />
          <Select
            label="Dependência"
            value={profile.dependence}
            placeholder="Não informar"
            optional
            onChange={(dependence) => setProfile({ ...profile, dependence })}
            options={dependences.map((item) => ({ value: item.id, label: item.label }))}
          />
          <TextArea
            label="Cursos ou séries"
            value={profile.courses}
            onChange={(courses) => setProfile({ ...profile, courses })}
            hint="Ex.: fundamental 1, médio regular, técnico em administração"
          />
          <Field
            label="Horário de funcionamento"
            value={profile.hours}
            onChange={(hours) => setProfile({ ...profile, hours })}
          />
          <fieldset>
            <legend className="text-sm text-muted">Turnos</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {shifts.map((item) => {
                const selected = profile.shifts.split(",").filter(Boolean);
                const on = selected.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      const next = on ? selected.filter((id) => id !== item.id) : [...selected, item.id];
                      setProfile({ ...profile, shifts: next.join(",") });
                    }}
                    className={
                      "min-h-11 rounded-full border px-3 text-sm " +
                      (on ? "border-accent bg-raised text-fg" : "border-line text-muted")
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-3 gap-3">
            <Field
              label="Matrículas"
              value={profile.enrollment}
              onChange={(enrollment) => setProfile({ ...profile, enrollment })}
            />
            <Field
              label="Mensalidade"
              value={profile.tuition}
              onChange={(tuition) => setProfile({ ...profile, tuition })}
            />
            <Field
              label="Ocupação"
              value={profile.occupancy}
              onChange={(occupancy) => setProfile({ ...profile, occupancy })}
            />
          </div>
          {error ? <p className="text-sm text-negative">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 w-full rounded-md bg-fg text-sm font-medium text-bg disabled:opacity-50"
          >
            {pending ? "Salvando…" : editing ? "Salvar ficha" : "Entrar no atlas"}
          </button>
        </form>
      </main>
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <textarea
        value={value}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full resize-none rounded-md border border-line bg-surface px-3 py-2 outline-none focus:border-accent"
      />
      {hint ? <span className="mt-1 block text-xs text-faint">{hint}</span> : null}
    </label>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 min-h-11 w-full rounded-md border border-line bg-surface px-3 outline-none focus:border-accent"
      />
    </label>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
  placeholder,
  optional,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  optional?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <select
        required={Boolean(placeholder) && !optional}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 min-h-11 w-full rounded-md border border-line bg-surface px-3 outline-none focus:border-accent"
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
