import { useState } from "react";
import { Ask } from "@/components/shell/ask";
import type { ToolCategory } from "@/lib/ferramentas";
import { useSchool } from "@/lib/school";

const filters: Array<ToolCategory | "Todas"> = ["Todas", "Atendimento", "Comercial", "Automação"];

export function FerramentasView() {
  const school = useSchool();
  const [filter, setFilter] = useState<(typeof filters)[number]>("Todas");
  const profile = school.profile;
  const tools = school.tools.filter((tool) => filter === "Todas" || tool.category === filter);

  if (!profile) return <p className="text-sm text-muted">A ficha da instituição ainda não foi salva.</p>;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 md:py-10">
      <p className="font-mono text-xs text-faint">A mesma leitura · Ferramentas</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">O que usar na operação</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        {profile.institutionName}. Seis ferramentas no máximo, pelo formato desta escola: atendimento, comercial e automação. Não é ranking pago e não tem preço que a base não tenha.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={
              "min-h-10 rounded-full border px-3 text-sm " +
              (filter === item ? "border-accent text-fg" : "border-line text-muted")
            }
          >
            {item}
          </button>
        ))}
      </div>
      <ol className="mt-4 border-t border-line">
        {tools.map((tool, index) => (
          <li key={tool.id} className="border-b border-line py-6">
            <p className="font-mono text-xs text-accent">
              0{index + 1} · {tool.category}
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight">{tool.name}</h2>
            <p className="mt-3 text-sm leading-relaxed">{tool.forThis}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted">{tool.how}</p>
            <p className="mt-3 text-sm leading-relaxed text-faint">{tool.notWhen}</p>
            <p className="mt-3">
              <Ask q={`Na minha operação, vale usar ${tool.name}? ${tool.forThis}`}>Levar ao assistente</Ask>
            </p>
          </li>
        ))}
      </ol>
      {tools.length === 0 ? <p className="py-6 text-sm text-muted">Nada nesta categoria para o formato da ficha.</p> : null}
    </main>
  );
}
