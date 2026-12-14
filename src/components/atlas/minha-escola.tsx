import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { cite } from "@/lib/fontes";
import { getProfile } from "@/lib/account.functions";
import { compact, int } from "@/lib/atlas-data";
import { findMunicipio, type Municipio } from "@/lib/territorio";
import type { Profile } from "@/lib/account";

export function MinhaEscola() {
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    getProfile()
      .then((row) => {
        if (live) setProfile(row);
      })
      .catch(() => {
        if (live) setProfile(null);
      });
    return () => {
      live = false;
    };
  }, []);

  if (profile === undefined) return <div className="h-64 animate-pulse rounded-lg bg-raised" />;
  if (!profile) {
    return <p className="text-sm text-muted">A ficha da instituição ainda não foi salva.</p>;
  }

  const municipio = findMunicipio(profile.city, profile.state);
  const enrollment = Number(profile.enrollment.replace(/\D/g, "")) || 0;

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-line bg-surface p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">{profile.institutionName}</h2>
            <p className="mt-1 text-xs text-faint">
              {profile.city || "Cidade não informada"}
              {profile.state ? ` · ${profile.state}` : ""}
              {profile.courses ? ` · ${profile.courses}` : ""}
            </p>
          </div>
          <Link to="/conta" className="text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
            Completar ficha
          </Link>
        </div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-3">
          <Stat k="Matrículas da escola" v={enrollment ? int(enrollment) : "não informada"} note={cite.ficha} />
          <Stat k="Mensalidade" v={profile.tuition || "não informada"} note={cite.ficha} />
          <Stat k="Ocupação" v={profile.occupancy || "não informada"} note={cite.ficha} />
        </dl>
      </section>

      {municipio ? (
        <MunicipioPanel municipio={municipio} enrollment={enrollment} />
      ) : (
        <p className="text-sm text-muted">
          {profile.city
            ? `Não achei “${profile.city}” na UF ${profile.state} na lista do IBGE. Confira o nome na ficha.`
            : "Informe a cidade na ficha para cruzar com o censo do município."}
        </p>
      )}
    </div>
  );
}

function MunicipioPanel({ municipio, enrollment }: { municipio: Municipio; enrollment: number }) {
  const share = enrollment && municipio.mat ? (enrollment / municipio.mat) * 100 : null;
  const p514 = (municipio.p59 ?? 0) + (municipio.p1014 ?? 0);
  return (
    <section className="rounded-lg border border-line bg-surface p-4 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">
          {municipio.nome} · {municipio.uf}
        </h2>
        <p className="font-mono text-xs text-faint">{cite.censo2024}</p>
      </div>
      <dl className="mt-5 grid gap-4 sm:grid-cols-4">
        <Stat k="Matrículas no município" v={int(municipio.mat)} note={`${int(municipio.esc)} escolas`} />
        <Stat k="Pública" v={int(municipio.pub)} note={cite.censo2024} />
        <Stat k="Privada" v={int(municipio.priv)} note={cite.censo2024} />
        <Stat
          k="A sua escola no município"
          v={share == null ? "—" : `${share.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}
          note={share == null ? "Falta a matrícula na ficha" : cite.ficha}
        />
      </dl>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <p className="text-xs text-faint">Matrícula por etapa · {cite.censo2024}</p>
          <dl className="mt-3 space-y-2">
            <Row k="Infantil" v={int(municipio.inf)} />
            <Row k="Fundamental" v={int(municipio.fund)} />
            <Row k="Médio" v={int(municipio.med)} />
            <Row k="Profissional" v={int(municipio.prof)} />
          </dl>
        </div>
        <div>
          <p className="text-xs text-faint">Pessoas na idade · {cite.ibgeMun}</p>
          <dl className="mt-3 space-y-2">
            <Row k="0 a 4 anos" v={compact(municipio.p04 ?? 0)} />
            <Row k="5 a 14 anos" v={compact(p514)} />
            <Row k="15 a 17 anos" v={compact(municipio.p1517 ?? 0)} />
          </dl>
          <p className="mt-3 text-xs leading-5 text-faint">
            O fundamental oficial é 6 a 14. A faixa de 5 a 14 inclui um ano a mais. Não é taxa de atendimento.
          </p>
        </div>
      </div>
    </section>
  );
}

function Stat({ k, v, note }: { k: string; v: string; note: string }) {
  return (
    <div>
      <dt className="text-xs text-faint">{k}</dt>
      <dd className="mt-1 font-mono text-2xl tabular-nums">{v}</dd>
      <p className="mt-1 text-xs text-faint">{note}</p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <dt className="text-muted">{k}</dt>
      <dd className="font-mono tabular-nums">{v}</dd>
    </div>
  );
}
