"use client";

import { useState } from "react";

import { CORES_REDE } from "@/lib/escola/concorrencia";
import { formatNumber } from "@/lib/format";

export type RadarPoint = {
  id: number;
  nome: string;
  rede: string;
  privada: boolean;
  alunos: number;
  km: number;
  /** Posição em km a leste (x) e a norte (y) da escola da ficha. */
  x: number;
  y: number;
};

const SIZE = 360;
const CENTER = SIZE / 2;
const REACH = 150;

const km = (value: number) => `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;

/**
 * As escolas ao redor, na posição real em relação à escola da ficha (norte para
 * cima). O tamanho do ponto é a matrícula. A lista completa fica na visão de
 * tabela do cartão, que é o caminho para teclado e leitor de tela.
 */
export function NeighbourRadar({ points, raioKm }: { points: RadarPoint[]; raioKm: number }) {
  const [active, setActive] = useState<number | null>(null);
  const scale = REACH / raioKm;
  const biggest = Math.max(...points.map((point) => point.alunos), 1);
  // Os maiores primeiro: os pequenos ficam por cima e continuam alcançáveis.
  const ordered = [...points].sort((a, b) => b.alunos - a.alunos);
  const current = points.find((point) => point.id === active) ?? null;

  return (
    <div className="grid items-center gap-6 md:grid-cols-[minmax(0,22.5rem)_minmax(0,1fr)]">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto w-full max-w-[22.5rem]" aria-hidden onMouseLeave={() => setActive(null)}>
        {[1, 0.5].map((part) => (
          <g key={part}>
            <circle cx={CENTER} cy={CENTER} r={REACH * part} fill="none" stroke="var(--color-line-strong)" strokeDasharray={part === 1 ? undefined : "3 4"} />
            <text x={CENTER} y={CENTER - REACH * part - 6} textAnchor="middle" className="fill-ink-3 text-[11px]">
              {km(raioKm * part)}
            </text>
          </g>
        ))}
        {ordered.map((point) => {
          const r = 4 + Math.sqrt(point.alunos / biggest) * 11;
          const on = point.id === active;
          return (
            <circle
              key={point.id}
              cx={CENTER + point.x * scale}
              cy={CENTER - point.y * scale}
              r={on ? r + 2 : r}
              fill={point.privada ? CORES_REDE.privada : CORES_REDE.publica}
              fillOpacity={active === null || on ? 0.9 : 0.35}
              stroke="var(--color-surface)"
              strokeWidth={2}
              className="cursor-pointer"
              onMouseEnter={() => setActive(point.id)}
              onClick={() => setActive(point.id)}
            />
          );
        })}
        <g>
          <circle cx={CENTER} cy={CENTER} r={7} fill="var(--color-ink)" stroke="var(--color-surface)" strokeWidth={2} />
          <text x={CENTER} y={CENTER + 22} textAnchor="middle" className="fill-ink text-[12px] font-semibold" stroke="var(--color-surface)" strokeWidth={3} paintOrder="stroke">
            Sua escola
          </text>
        </g>
      </svg>

      <div className="min-w-0 text-sm" aria-live="polite">
        {current ? (
          <div className="pop-in">
            <p className="font-serif text-xl leading-snug font-medium text-ink wrap-anywhere">{current.nome}</p>
            <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
              <dt className="text-ink-2">Rede</dt>
              <dd className="font-medium text-ink">{current.rede}</dd>
              <dt className="text-ink-2">Alunos na etapa</dt>
              <dd className="font-medium text-ink">{formatNumber(current.alunos)}</dd>
              <dt className="text-ink-2">Distância</dt>
              <dd className="font-medium text-ink">{km(current.km)} em linha reta</dd>
            </dl>
          </div>
        ) : (
          <p className="text-ink-2">
            Passe o mouse ou toque em um ponto para ver a escola. O tamanho do ponto é o número de alunos na etapa; o norte fica para cima.
          </p>
        )}
      </div>
    </div>
  );
}
