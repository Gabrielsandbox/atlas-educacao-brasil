import Link from "next/link";

import type { Story } from "@/lib/data/feed";
import type { School } from "@/lib/data/school";
import { teachingLevels } from "@/lib/escola/account";
import { int } from "@/lib/escola/atlas-data";
import { cite } from "@/lib/escola/fontes";
import { ufNames } from "@/lib/escola/lugar";
import { plain } from "@/lib/escola/territorio";

/** A matéria cita a cidade, o nome do estado ou a sigla da UF da ficha? */
function mentionsPlace(story: Story, city: string, uf: string): boolean {
  const hay = plain(`${story.title} ${story.summary}`);
  const cityName = plain(city);
  if (cityName.length > 3 && hay.includes(cityName)) return true;
  const stateName = ufNames[uf] ? plain(ufNames[uf]) : "";
  if (stateName && hay.includes(stateName)) return true;
  return uf.length === 2 && new RegExp(`\\b${uf.toLowerCase()}\\b`).test(hay);
}

/** Abre o feed com o recorte da escola: o censo da cidade e as matérias que a citam. */
export function Briefing({ school, stories }: { school: School; stories: Story[] }) {
  const { profile, municipio } = school;
  const level = teachingLevels.find((item) => item.id === profile.teachingLevel)?.label;
  const local = stories.filter((story) => mentionsPlace(story, profile.city, profile.state)).slice(0, 3);

  return (
    <section aria-labelledby="briefing" className="rounded-card border border-line bg-surface p-5 md:p-6">
      <p className="text-sm font-semibold text-brand-strong">Para a sua escola</p>
      <h2 id="briefing" className="mt-1 max-w-2xl font-serif text-2xl leading-snug font-medium text-ink text-balance">
        {municipio ? `${municipio.nome} tem ${int(municipio.mat)} matrículas na educação básica.` : "O briefing usa a cidade da ficha."}
      </h2>
      <p className="mt-2 max-w-2xl text-ink-2">
        {level ? `${level}. ` : ""}
        {profile.institutionName}. As matérias abaixo só entram se citam a cidade ou o estado. O número é do censo, não da notícia.
      </p>
      {municipio ? (
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          {[
            { label: "0 a 4 anos", value: municipio.p04 ?? 0 },
            { label: "5 a 14 anos", value: (municipio.p59 ?? 0) + (municipio.p1014 ?? 0) },
            { label: "15 a 17 anos", value: municipio.p1517 ?? 0 },
          ].map((row) => (
            <div key={row.label} className="flex items-baseline gap-2">
              <dt className="text-ink-2">{row.label}</dt>
              <dd className="font-semibold text-ink">{int(row.value)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <Link href="/instituicao" className="mt-3 inline-block text-sm font-medium text-brand-strong underline-offset-4 hover:underline">
          Ajustar a cidade na ficha
        </Link>
      )}

      {local.length > 0 ? (
        <ul className="mt-5 divide-y divide-line border-t border-line">
          {local.map((story) => (
            <li key={story.id} className="py-3 last:pb-0">
              <a href={story.sources[0]?.url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline-offset-4 hover:underline">
                {story.title}
              </a>
              <p className="text-sm text-ink-3">{[...new Set(story.sources.map((source) => source.name))].join(", ")}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 border-t border-line pt-4 text-sm text-ink-2">
          Nenhuma matéria desta edição cita {profile.city || ufNames[profile.state] || "o seu estado"}.
        </p>
      )}
      <p className="mt-4 text-sm text-ink-3">
        {cite.censo2024}
        {municipio ? `. ${cite.ibgeMun}` : ""}
      </p>
    </section>
  );
}
