import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { Profile } from "@/lib/account";
import { teachingLevels } from "@/lib/account";
import { getProfile } from "@/lib/account.functions";
import { int } from "@/lib/atlas-data";
import { cite } from "@/lib/fontes";
import type { FeedStory } from "@/lib/feed";
import { findMunicipio, plain } from "@/lib/territorio";

const ufName: Record<string, string> = {
  AC: "acre", AL: "alagoas", AM: "amazonas", AP: "amapa", BA: "bahia", CE: "ceara",
  DF: "distrito federal", ES: "espirito santo", GO: "goias", MA: "maranhao", MG: "minas gerais",
  MS: "mato grosso do sul", MT: "mato grosso", PA: "para", PB: "paraiba", PE: "pernambuco",
  PI: "piaui", PR: "parana", RJ: "rio de janeiro", RN: "rio grande do norte", RO: "rondonia",
  RR: "roraima", RS: "rio grande do sul", SC: "santa catarina", SE: "sergipe", SP: "sao paulo", TO: "tocantins",
};

function mentionsPlace(story: FeedStory, city: string, uf: string) {
  const hay = plain(`${story.title} ${story.summary}`);
  const cityName = plain(city);
  if (cityName.length > 3 && hay.includes(cityName)) return true;
  const name = ufName[uf];
  if (name && hay.includes(name)) return true;
  return new RegExp(`\\b${uf.toLowerCase()}\\b`).test(hay);
}

export function Briefing({ stories }: { stories: FeedStory[] }) {
  const [profile, setProfile] = useState<Profile | null>(null);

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

  if (!profile) return null;
  const municipio = findMunicipio(profile.city, profile.state);
  const level = teachingLevels.find((item) => item.id === profile.teachingLevel)?.label;
  const local = stories.filter((story) => mentionsPlace(story, profile.city, profile.state)).slice(0, 3);

  return (
    <section className="mt-8 border-b border-line pb-8">
      <p className="font-mono text-xs text-accent">Para a sua escola</p>
      <h2 className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight">
        {municipio
          ? `${municipio.nome} tem ${int(municipio.mat)} matrículas na básica.`
          : "O briefing usa a cidade da ficha."}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        {level ? `${level}. ` : ""}
        {profile.institutionName}. A edição abaixo só entra se a matéria cita a cidade ou a UF. O número é o censo, não a notícia.
      </p>
      <p className="mt-3 font-mono text-xs text-faint">
        {cite.censo2024}
        {municipio ? ` · ${cite.ibgeMun}` : ""}
      </p>
      {municipio ? (
        <p className="mt-3 text-sm text-muted">
          0 a 4 anos: {int(municipio.p04 ?? 0)}. 5 a 14: {int((municipio.p59 ?? 0) + (municipio.p1014 ?? 0))}. 15 a 17:{" "}
          {int(municipio.p1517 ?? 0)}.
        </p>
      ) : (
        <Link to="/conta" className="mt-3 inline-flex min-h-11 items-center text-sm text-fg underline-offset-4 hover:underline">
          Ajustar a cidade na ficha
        </Link>
      )}
      {local.length > 0 ? (
        <ul className="mt-5 divide-y divide-line border-t border-line">
          {local.map((story) => (
            <li key={story.id} className="py-3">
              <a href={story.sources[0]?.url} className="text-sm text-fg hover:text-accent">
                {story.title}
              </a>
              <p className="mt-1 text-xs text-faint">{story.sources.map((source) => source.name).join(" · ")}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted">Nenhuma matéria desta edição cita {profile.city || "a sua UF"}.</p>
      )}
    </section>
  );
}
