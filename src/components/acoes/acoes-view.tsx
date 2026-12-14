import { Link } from "@tanstack/react-router";
import type { Action } from "@/lib/acoes";
import { useSchool } from "@/lib/school";
import { Ask } from "@/components/shell/ask";

export function AcoesView() {
  const school = useSchool();
  const profile = school.profile;
  if (!profile || !school.place) return <p className="text-sm text-muted">A ficha da instituição ainda não foi salva.</p>;

  const actions = school.actions;
  const [lead, ...rest] = actions;
  const place = school.place;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 md:py-10">
      <p className="font-mono text-xs text-faint">A mesma leitura · Ações</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">O que fazer neste ano</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        {profile.institutionName}
        {place.municipio ? ` em ${place.cityLabel}` : ""}. Estas ações usam a demografia de{" "}
        <Link to="/lugar" className="text-fg underline-offset-4 hover:underline">
          {place.cityLabel}
        </Link>{" "}
        e o anúncio de{" "}
        <Link to="/marketing" className="text-fg underline-offset-4 hover:underline">
          Marketing
        </Link>
        .
      </p>
      {!place.municipio ? (
        <p className="mt-3 text-sm text-muted">
          A cidade da ficha não bateu com um município. As ações ficam no corte do país.{" "}
          <Link to="/conta" className="text-fg underline-offset-4 hover:underline">
            Ajustar a ficha
          </Link>
        </p>
      ) : null}

      {lead ? <Lead action={lead} /> : null}
      {rest.length > 0 ? (
        <ol className="mt-2 border-t border-line">
          {rest.map((action, index) => (
            <li key={action.id} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-line py-6">
              <span className="font-mono text-xs text-accent">0{index + 2}</span>
              <ActionBody action={action} />
            </li>
          ))}
        </ol>
      ) : null}
    </main>
  );
}

function Lead({ action }: { action: Action }) {
  return (
    <article className="mt-10 border-b border-line pb-8">
      <p className="font-mono text-xs text-accent">01 · a primeira</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{action.title}</h2>
      <ActionBody action={action} />
    </article>
  );
}

function ActionBody({ action }: { action: Action }) {
  return (
    <div>
        <p className="mt-3 text-sm leading-relaxed">{action.move}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">{action.why}</p>
        <p className="mt-3 font-mono text-xs text-faint">{action.source}</p>
        <p className="mt-3">
          <Ask q={`${action.title}. ${action.move}`}>Levar ao assistente</Ask>
        </p>
    </div>
  );
}
