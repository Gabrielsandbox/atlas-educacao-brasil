"use client";

import { useId, useMemo, useRef, useState } from "react";

import { Ask } from "@/components/escola/ask";
import { cn } from "@/lib/cn";
import map from "@/data/brasil-ufs.json";
import { formatCount, formatNumber, formatPercent } from "@/lib/format";
import { CLASSES, MAP_METRICS, classBreaks, classOf, type MetricId, type UfRow } from "@/lib/market/uf-map";

// Uma cor só, do escuro ao claro: no mapa a cor diz quantidade, não categoria.
// Sobre o fundo escuro, o valor baixo fica perto do fundo e o alto acende.
const RAMP = ["#173a3c", "#1a5658", "#1c7672", "#1f9d93", "#8adcd3"];

// Estados pequenos demais para a sigla caber dentro do contorno.
const NO_LABEL = new Set(["DF", "RJ", "ES", "SE", "AL", "PE", "PB", "RN"]);

function valueLabel(row: UfRow, metric: MetricId): string {
  return metric === "mat" ? formatCount(row.mat) : formatPercent(row[metric]);
}

type Props = {
  rows: UfRow[];
  /** UF que abre selecionada: a da ficha da escola, quando existe. */
  initial: string;
};

/** Mapa do Brasil por estado. Passar o mouse ou tocar em um estado mostra os números dele ao lado. */
export function BrazilMap({ rows, initial }: Props) {
  const [metric, setMetric] = useState<MetricId>("mat");
  const [selected, setSelected] = useState(rows.some((row) => row.uf === initial) ? initial : (rows[0]?.uf ?? ""));
  const [hover, setHover] = useState<{ uf: string; x: number; y: number } | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const selectId = useId();

  const byUf = useMemo(() => new Map(rows.map((row) => [row.uf, row])), [rows]);
  const breaks = useMemo(() => classBreaks(rows.map((row) => row[metric])), [rows, metric]);
  const current = MAP_METRICS.find((item) => item.id === metric)!;
  const shown = byUf.get(hover?.uf ?? selected) ?? rows[0];
  const hovered = hover ? byUf.get(hover.uf) : undefined;
  // O estado em destaque é desenhado por último, para o contorno ficar por cima dos vizinhos.
  const ordered = useMemo(
    () => [...map.ufs].sort((a, b) => Number(a.uf === shown?.uf) - Number(b.uf === shown?.uf)),
    [shown?.uf],
  );

  if (!shown) return null;

  const lower = (index: number) => (index === 0 ? Math.min(...rows.map((row) => row[metric])) : breaks[index - 1]);
  const range = (index: number) =>
    current.percent
      ? `${formatNumber(lower(index), 1)} a ${formatPercent(breaks[index])}`
      : `${formatCount(lower(index))} a ${formatCount(breaks[index])}`;

  const stages = [
    { label: "Infantil", value: shown.inf },
    { label: "Fundamental", value: shown.fund },
    { label: "Médio", value: shown.med },
    { label: "Profissional", value: shown.prof },
  ];
  const widest = Math.max(...stages.map((stage) => stage.value), 1);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="O que o mapa mostra" className="scroll-strip flex max-w-full rounded-control bg-well p-0.5 text-sm">
          {MAP_METRICS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={metric === item.id}
              onClick={() => setMetric(item.id)}
              className={cn(
                "h-8 shrink-0 rounded-md px-2.5 font-medium whitespace-nowrap transition-colors sm:px-3 pointer-coarse:h-9",
                metric === item.id ? "bg-surface text-ink ring-1 ring-line" : "text-ink-2 hover:text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor={selectId} className="text-ink-2">
            Estado
          </label>
          <select
            id={selectId}
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
            className="h-9 rounded-control border border-line-strong bg-surface px-2 text-ink"
          >
            {rows.map((row) => (
              <option key={row.uf} value={row.uf}>
                {row.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <div>
          <div ref={frame} className="relative mx-auto max-w-[520px]">
            <svg
              viewBox={`0 0 ${map.largura} ${map.altura}`}
              role="img"
              aria-label={`Mapa do Brasil por estado, colorido por ${current.legend.toLowerCase()}. Os mesmos números estão na tabela e no seletor de estado.`}
              className="block h-auto w-full"
              onMouseLeave={() => setHover(null)}
            >
              {ordered.map((shape) => {
                const row = byUf.get(shape.uf);
                if (!row) return null;
                const level = classOf(row[metric], breaks);
                const active = shape.uf === shown.uf;
                return (
                  <g key={shape.uf}>
                    <path
                      d={shape.d}
                      fill={RAMP[level]}
                      stroke={active ? "var(--color-ink)" : "var(--color-surface)"}
                      strokeWidth={active ? 1.75 : 0.9}
                      strokeLinejoin="round"
                      className="cursor-pointer"
                      onMouseMove={(event) => {
                        const box = frame.current?.getBoundingClientRect();
                        // A etiqueta acompanha o mouse, sem sair pelas laterais do mapa.
                        if (box) setHover({ uf: shape.uf, x: Math.min(Math.max(event.clientX - box.left, 70), box.width - 70), y: event.clientY - box.top });
                      }}
                      onClick={() => setSelected(shape.uf)}
                    />
                    {NO_LABEL.has(shape.uf) ? null : (
                      <text
                        x={shape.x}
                        y={shape.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="11"
                        fontWeight="600"
                        fill={level >= 3 ? "#0c1113" : "var(--color-ink)"}
                        className="pointer-events-none select-none"
                      >
                        {shape.uf}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            {hover && hovered ? (
              <div
                aria-hidden
                className="pointer-events-none absolute z-10 rounded-control bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-paper shadow-lift"
                style={{ left: hover.x, top: hover.y - 12, transform: "translate(-50%, -100%)" }}
              >
                <span className="font-semibold">{hovered.nome}</span>
                <span className="ml-2 text-paper/70">{valueLabel(hovered, metric)}</span>
              </div>
            ) : null}
          </div>

          <div className="mx-auto mt-3 max-w-[520px]">
            <p className="text-sm text-ink-2">{current.legend}</p>
            <ul className="mt-1.5 grid grid-cols-5 gap-1 text-xs text-ink-2">
              {Array.from({ length: CLASSES }, (_, index) => (
                <li key={index}>
                  <span aria-hidden className="block h-2 rounded-sm" style={{ background: RAMP[index] }} />
                  <span className="mt-1 block leading-tight">{range(index)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <section aria-live="polite" className="rounded-card border border-line bg-paper p-5">
          <p className="text-sm text-ink-3">{shown.uf}</p>
          <h3 className="text-2xl leading-tight font-medium text-ink">{shown.nome}</h3>

          <p className="mt-4 text-[1.75rem] leading-none font-semibold text-ink">{formatNumber(shown.mat)}</p>
          <p className="mt-1 text-sm text-ink-2">matrículas na educação básica em 2024</p>

          <ul className="mt-5 flex flex-col gap-2.5">
            {stages.map((stage) => (
              <li key={stage.label} className="grid grid-cols-[92px_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                <span className="text-ink-2">{stage.label}</span>
                <span aria-hidden className="h-2 rounded-sm bg-sunken">
                  <span className="block h-full rounded-sm bg-brand" style={{ width: `${Math.max((stage.value / widest) * 100, 1)}%` }} />
                </span>
                <span className="text-right font-medium text-ink">{formatCount(stage.value)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line pt-4 text-sm">
            <div>
              <dt className="text-ink-3">Rede privada</dt>
              <dd className="mt-0.5 font-medium text-ink">{formatPercent(shown.privShare)}</dd>
              <dd className="text-ink-2">{formatCount(shown.priv)} matrículas</dd>
            </div>
            <div>
              <dt className="text-ink-3">Rede pública</dt>
              <dd className="mt-0.5 font-medium text-ink">{formatPercent(100 - shown.privShare)}</dd>
              <dd className="text-ink-2">{formatCount(shown.pub)} matrículas</dd>
            </div>
            <div>
              <dt className="text-ink-3">Tempo integral</dt>
              <dd className="mt-0.5 font-medium text-ink">{formatPercent(shown.integralShare)}</dd>
              <dd className="text-ink-2">{formatCount(shown.integral)} matrículas</dd>
            </div>
            <div>
              <dt className="text-ink-3">População de 0 a 17</dt>
              <dd className="mt-0.5 font-medium text-ink">{formatCount(shown.p04 + shown.p514 + shown.p1517)}</dd>
              <dd className="text-ink-2">Censo 2022</dd>
            </div>
          </dl>

          <div className="mt-5 border-t border-line pt-4">
            <Ask q={`Como está a matrícula da educação básica em ${shown.nome} e o que isso muda para a minha escola?`}>
              Perguntar sobre {shown.nome}
            </Ask>
          </div>
        </section>
      </div>
    </div>
  );
}
